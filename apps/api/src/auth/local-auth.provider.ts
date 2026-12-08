import { HttpStatus, Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { ApiException } from '../common/errors.js';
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
import { CredentialsService } from './credentials.service.js';
import { normalizeIdentifier, normalizePhone } from './identifier.js';
import type { Identity } from './identity.js';
import { LoginFailureLimiter } from './login-failure-limiter.js';
import type { OtpPurpose } from './otp.js';
import { OtpRequestLimiter } from './otp-request-limiter.js';
import { OTP_TTL_SECONDS, OtpService } from './otp.service.js';
import { PasswordService } from './password.service.js';
import { parseRefreshToken } from './refresh-token.js';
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
    const userId = existing ? existing.userId : await this.users.createVerifiedPhoneUser(phone);
    if (existing) {
      await this.users.recordPhoneLogin(userId);
    }

    const session = await this.sessions.create(userId, input.deviceName, 'school_app');
    await this.audit.record({
      action: 'auth.otp_verified',
      actorUserId: userId,
      targetType: 'session',
      targetId: session.sessionId,
      sessionId: session.sessionId,
      ip: meta.ip,
      metadata: { newUser: !existing },
    });
    const profile = await this.users.getOwnProfile(userId);
    return {
      ...(await this.tokens(userId, session.sessionId, session.refreshToken, session.expiresAt)),
      user: { id: userId, fullName: profile?.fullName ?? '' },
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
    let check: 'ok' | 'wrong' | 'expired' = 'wrong';
    if (user?.status === 'active') {
      check = await this.credentials.verifyPassword(user.userId, input.password);
    } else {
      await this.passwords.verifyDummy(input.password);
    }

    // An expired temporary password gets the same answer as a wrong one (no enumeration); the
    // audit entry says why, for the Admin who issues a new one.
    if (!user || check !== 'ok') {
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
    const session = await this.sessions.create(user.userId, input.deviceName);
    await this.audit.record({
      action: 'auth.login_succeeded',
      actorUserId: user.userId,
      targetType: 'session',
      targetId: session.sessionId,
      ip: meta.ip,
    });
    await this.users.recordLogin(user.userId);
    const profile = await this.users.getOwnProfile(user.userId);
    return {
      ...(await this.tokens(
        user.userId,
        session.sessionId,
        session.refreshToken,
        session.expiresAt,
      )),
      user: { id: user.userId, fullName: profile?.fullName ?? '' },
      mustChangePassword: await this.credentials.mustChangePassword(user.userId),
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
