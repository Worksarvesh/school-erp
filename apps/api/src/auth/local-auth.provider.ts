import { HttpStatus, Injectable } from '@nestjs/common';
import { type AuditEntry, AuditService } from '../audit/audit.service.js';
import { ApiException } from '../common/errors.js';
import { uuidv7 } from '../common/uuid.js';
import { PrismaService } from '../database/prisma.service.js';
import { withUserContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import { UsersService } from '../users/users.service.js';
import { ACCESS_TOKEN_TTL_SECONDS, AccessTokenService } from './access-token.service.js';
import {
  AuthProvider,
  type LoginInput,
  type LoginResult,
  type OtpLoginInput,
  type OtpLoginResult,
  type RequestMeta,
  type TokenPair,
} from './auth-provider.js';
import { CredentialsService, type PasswordCheck } from './credentials.service.js';
import { normalizeIdentifier, normalizePhone } from './identifier.js';
import type { Identity } from './identity.js';
import { LoginFailureLimiter } from './login-failure-limiter.js';
import type { OtpPurpose } from './otp.js';
import { OtpRequestLimiter } from './otp-request-limiter.js';
import { OTP_TTL_SECONDS, OtpService } from './otp.service.js';
import { PasswordService } from './password.service.js';
import {
  formatRefreshToken,
  newRefreshSecret,
  parseRefreshToken,
  REFRESH_TOKEN_TTL_MS,
} from './refresh-token.js';
import { SessionsService } from './sessions.service.js';

// One answer for unknown account, disabled account and wrong password: no account enumeration.
const invalidCredentials = () =>
  new ApiException(HttpStatus.UNAUTHORIZED, 'invalid_credentials', 'Invalid login details');
const invalidRefresh = () =>
  new ApiException(HttpStatus.UNAUTHORIZED, 'invalid_refresh_token', 'Sign in again');
const tooManyAttempts = () =>
  new ApiException(
    HttpStatus.TOO_MANY_REQUESTS,
    'too_many_requests',
    'Too many attempts, try again later',
  );
// A new code for the same number within the resend cooldown; the earlier code stays valid.
const resendTooSoon = (retryAfterSeconds: number) =>
  new ApiException(
    HttpStatus.TOO_MANY_REQUESTS,
    'otp_resend_too_soon',
    'Wait before asking for a new code',
    { retryAfterSeconds },
  );
// One answer for wrong, expired, missing or used codes, and for disabled accounts.
const invalidOtp = () =>
  new ApiException(HttpStatus.UNAUTHORIZED, 'invalid_otp', 'Invalid or expired code');
const invalidPhone = () =>
  new ApiException(HttpStatus.BAD_REQUEST, 'invalid_phone', 'Enter a valid mobile number');

/** A principal's code may have been issued for login or for registration. */
const PRINCIPAL_PURPOSES: OtpPurpose[] = ['principal_login', 'principal_registration'];

@Injectable()
export class LocalAuthProvider extends AuthProvider {
  constructor(
    private readonly users: UsersService,
    private readonly credentials: CredentialsService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionsService,
    private readonly accessTokens: AccessTokenService,
    private readonly limiter: LoginFailureLimiter,
    private readonly audit: AuditService,
    private readonly otp: OtpService,
    private readonly otpLimiter: OtpRequestLimiter,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async requestOtp(rawPhone: string, meta: RequestMeta): Promise<{ expiresInSeconds: number }> {
    const phone = normalizePhone(rawPhone);
    if (!phone) {
      throw invalidPhone();
    }
    const refused = this.otpLimiter.tryAcquire(phone);
    if (refused) {
      await this.audit.record({ action: 'auth.otp_rate_limited', ip: meta.ip });
      throw refused.reason === 'cooldown'
        ? resendTooSoon(refused.retryAfterSeconds)
        : tooManyAttempts();
    }
    // Principals can always register, so a code is issued for every valid number: the answer
    // never depends on whether the number is known.
    const user = await this.users.findLoginUser(phone);
    await this.otp.issue(phone, user ? 'principal_login' : 'principal_registration', meta.ip);
    await this.audit.record({ action: 'auth.otp_requested', ip: meta.ip });
    return { expiresInSeconds: OTP_TTL_SECONDS };
  }

  async loginWithOtp(input: OtpLoginInput, meta: RequestMeta): Promise<OtpLoginResult> {
    const phone = normalizePhone(input.phone);
    const check = phone ? await this.otp.verify(phone, PRINCIPAL_PURPOSES, input.code) : 'none';
    if (check === 'locked') {
      await this.audit.record({ action: 'auth.otp_locked', ip: meta.ip });
      throw tooManyAttempts();
    }
    if (check !== 'ok' || !phone) {
      await this.audit.record({ action: 'auth.otp_failed', ip: meta.ip });
      throw invalidOtp();
    }

    const existing = await this.users.findLoginUser(phone);
    if (existing && existing.status !== 'active') {
      await this.audit.record({
        action: 'auth.otp_failed',
        actorUserId: existing.userId,
        ip: meta.ip,
      });
      throw invalidOtp();
    }
    const userId = existing ? existing.userId : uuidv7();
    const { session, fullName } = await this.startSession(
      userId,
      async (tx) => {
        if (existing) {
          return this.users.recordLoginIn(tx, userId, 'phone');
        }
        await this.users.createVerifiedPhoneUserIn(tx, userId, phone);
        return '';
      },
      input.deviceName,
      'school_app',
      (sessionId) => ({
        action: 'auth.otp_verified',
        actorUserId: userId,
        targetType: 'session',
        targetId: sessionId,
        sessionId,
        ip: meta.ip,
        metadata: { newUser: !existing },
      }),
    );
    return {
      ...(await this.tokens(userId, session.sessionId, session.refreshToken, session.expiresAt)),
      user: { id: userId, fullName },
      mustChangePassword: false,
      isNewUser: !existing,
    };
  }

  async login(input: LoginInput, meta: RequestMeta): Promise<LoginResult> {
    const identifier = normalizeIdentifier(input.identifier);
    // Rate-limit key: the normalised identifier, so "+91 98..." and "98..." count together.
    const limitKey = identifier ?? input.identifier.trim().toLowerCase();
    if (this.limiter.isBlocked(limitKey)) {
      await this.audit.record({ action: 'auth.login_rate_limited', ip: meta.ip });
      throw tooManyAttempts();
    }

    const user = identifier ? await this.users.findLoginUser(identifier) : null;
    let check: PasswordCheck = 'wrong';
    if (user?.status === 'active') {
      check = await this.credentials.verifyPassword(user.userId, input.password);
    } else {
      await this.passwords.verifyDummy(input.password);
    }

    // An expired temporary password gets the same answer as a wrong one (no enumeration); the
    // audit entry says why, for the Admin who issues a new one.
    if (!user || (check !== 'ok' && check !== 'ok_temporary')) {
      this.limiter.recordFailure(limitKey);
      await this.audit.record({
        action: 'auth.login_failed',
        actorUserId: user?.userId ?? null,
        ip: meta.ip,
        ...(check === 'expired' && { metadata: { reason: 'temporary_password_expired' } }),
      });
      throw invalidCredentials();
    }

    this.limiter.reset(limitKey);
    const { session, fullName } = await this.startPasswordSession(
      user.userId,
      input.deviceName,
      meta.ip,
    );
    return {
      ...(await this.tokens(
        user.userId,
        session.sessionId,
        session.refreshToken,
        session.expiresAt,
      )),
      user: { id: user.userId, fullName },
      mustChangePassword: check === 'ok_temporary',
    };
  }

  async refresh(refreshToken: string, meta: RequestMeta): Promise<TokenPair> {
    const parsed = parseRefreshToken(refreshToken);
    const userId = parsed ? await this.sessions.findOwner(parsed.sessionId) : null;
    if (!parsed || !userId) {
      throw invalidRefresh();
    }

    const profile = await this.users.getOwnProfile(userId);
    if (profile?.status !== 'active') {
      await this.sessions.revoke(userId, parsed.sessionId, 'user_disabled');
      throw invalidRefresh();
    }

    const result = await this.sessions.rotate(userId, parsed.sessionId, parsed.secret);
    if (result.status === 'reused') {
      await this.audit.record({
        action: 'auth.refresh_reuse_detected',
        actorUserId: userId,
        targetType: 'session',
        targetId: parsed.sessionId,
        ip: meta.ip,
      });
    }
    if (result.status !== 'rotated') {
      throw invalidRefresh();
    }
    return this.tokens(userId, result.sessionId, result.refreshToken, result.expiresAt);
  }

  async logout(identity: Identity, meta: RequestMeta): Promise<void> {
    await this.sessions.revoke(identity.userId, identity.sessionId, 'logout');
    await this.audit.record({
      action: 'auth.logout',
      actorUserId: identity.userId,
      targetType: 'session',
      targetId: identity.sessionId,
      ip: meta.ip,
    });
  }

  async logoutAll(identity: Identity, meta: RequestMeta): Promise<number> {
    const revoked = await this.sessions.revokeAll(identity.userId, 'logout_all');
    await this.audit.record({
      action: 'auth.logout_all',
      actorUserId: identity.userId,
      ip: meta.ip,
      metadata: { revoked },
    });
    return revoked;
  }

  async revokeSession(identity: Identity, sessionId: string, meta: RequestMeta): Promise<boolean> {
    const revoked = await this.sessions.revoke(identity.userId, sessionId, 'revoked_by_user');
    if (revoked) {
      await this.audit.record({
        action: 'auth.session_revoked',
        actorUserId: identity.userId,
        targetType: 'session',
        targetId: sessionId,
        ip: meta.ip,
      });
    }
    return revoked;
  }

  /**
   * After a successful sign-in: the user's own row (`recordUser`, returns the display name), the new
   * session and its audit entry in one user-context transaction, so they commit together in one
   * round trip each.
   */
  private startSession(
    userId: string,
    recordUser: (tx: Prisma.TransactionClient) => Promise<string>,
    deviceName: string | undefined,
    clientApp: 'school_app' | undefined,
    auditEntry: (sessionId: string) => AuditEntry,
  ) {
    return withUserContext(this.prisma, userId, async (tx) => {
      const fullName = await recordUser(tx);
      const session = await this.sessions.createIn(tx, userId, deviceName, clientApp);
      await this.audit.recordIn(tx, auditEntry(session.sessionId));
      return { session, fullName };
    });
  }

  /**
   * Password sign-in writes: login time, new session and its audit entry in ONE statement (the
   * same three rows startSession writes, 3 round trips fewer on a remote database), in one
   * user-context transaction so they still commit together.
   */
  private startPasswordSession(userId: string, deviceName: string | undefined, ip: string | null) {
    const { secret, hash } = newRefreshSecret();
    const sessionId = uuidv7();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    return withUserContext(this.prisma, userId, async (tx) => {
      const rows = await tx.$queryRaw<{ full_name: string }[]>`
        WITH u AS (
          UPDATE users SET last_login_at = now(), updated_at = now()
          WHERE id = ${userId}::uuid RETURNING full_name
        ), s AS (
          INSERT INTO sessions (id, user_id, token_hash, device_name, expires_at)
          VALUES (${sessionId}::uuid, ${userId}::uuid, ${hash}, ${deviceName ?? null}, ${expiresAt})
        ), a AS (
          INSERT INTO audit_logs (id, actor_user_id, module, action, target_type, target_id, ip)
          VALUES (${uuidv7()}::uuid, ${userId}::uuid, 'auth', 'auth.login_succeeded', 'session',
                  ${sessionId}::uuid, ${ip})
        )
        SELECT full_name FROM u`;
      if (rows.length !== 1) {
        throw new Error('sign-in user row missing');
      }
      return {
        fullName: rows[0]!.full_name,
        session: { sessionId, refreshToken: formatRefreshToken(sessionId, secret), expiresAt },
      };
    });
  }

  private async tokens(
    userId: string,
    sessionId: string,
    refreshToken: string,
    refreshExpiresAt: Date,
  ): Promise<TokenPair> {
    return {
      accessToken: await this.accessTokens.sign({ userId, sessionId }),
      accessTokenExpiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshToken,
      refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
    };
  }
}
