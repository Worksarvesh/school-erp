import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { PrismaService } from '../database/prisma.service.js';
import { readAsUser, withUserContext } from '../database/school-context.js';
import { PasswordService } from './password.service.js';

export type TemporaryPasswordChange = 'changed' | 'wrong_password' | 'not_temporary';
/** `expired`: the right temporary password, but older than TEMP_PASSWORD_TTL_DAYS. */
/** `ok_temporary`: right password, but a temporary one the account must replace first. */
export type PasswordCheck = 'ok' | 'ok_temporary' | 'wrong' | 'expired';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The auth module owns the `credentials` table (password hashes). */
@Injectable()
export class CredentialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Checks a sign-in password. A temporary password stops working TEMP_PASSWORD_TTL_DAYS after it
   * was issued (temp_password_issued_at; null, for ones issued before expiry existed, never
   * expires); the Principal or Admin then issues a new one.
   */
  async verifyPassword(userId: string, password: string): Promise<PasswordCheck> {
    const [credential] = await readAsUser<{
      passwordHash: string;
      mustChangePassword: boolean;
      tempPasswordIssuedAt: Date | null;
    }>(
      this.prisma,
      userId,
      Prisma.sql`SELECT password_hash AS "passwordHash", must_change_password AS "mustChangePassword",
          temp_password_issued_at AS "tempPasswordIssuedAt"
        FROM credentials WHERE user_id = c.uid`,
    );
    if (!credential) {
      await this.passwords.verifyDummy(password);
      return 'wrong';
    }
    if (!(await this.passwords.verify(credential.passwordHash, password))) {
      return 'wrong';
    }
    if (!credential.mustChangePassword) {
      return 'ok';
    }
    const issued = credential.tempPasswordIssuedAt;
    return issued && Date.now() - issued.getTime() > this.config.tempPasswordTtlDays * DAY_MS
      ? 'expired'
      : 'ok_temporary';
  }

  /** True while the account still has a temporary password (first sign-in or after a reset). */
  async mustChangePassword(userId: string): Promise<boolean> {
    const credential = await withUserContext(this.prisma, userId, (tx) =>
      tx.credential.findUnique({ where: { userId }, select: { mustChangePassword: true } }),
    );
    return credential?.mustChangePassword ?? false;
  }

  /**
   * When the account's temporary password stops working (issued + TEMP_PASSWORD_TTL_DAYS), or null
   * when it has no temporary password, or one issued before expiry existed (no date to show).
   */
  async temporaryPasswordExpiresAt(userId: string): Promise<Date | null> {
    const credential = await withUserContext(this.prisma, userId, (tx) =>
      tx.credential.findUnique({
        where: { userId },
        select: { mustChangePassword: true, tempPasswordIssuedAt: true },
      }),
    );
    const issued = credential?.mustChangePassword ? credential.tempPasswordIssuedAt : null;
    return issued ? new Date(issued.getTime() + this.config.tempPasswordTtlDays * DAY_MS) : null;
  }

  /**
   * Replaces a temporary password with one the user chose. Only while must_change_password is
   * set: any other password change needs step-up verification (not built yet). Every other session
   * of the user ends in the same transaction; `keepSessionId` (the caller's own) stays signed in.
   */
  async changeTemporaryPassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    keepSessionId: string,
  ): Promise<TemporaryPasswordChange> {
    const credential = await withUserContext(this.prisma, userId, (tx) =>
      tx.credential.findUnique({
        where: { userId },
        select: { passwordHash: true, mustChangePassword: true },
      }),
    );
    if (!credential?.mustChangePassword) {
      return 'not_temporary';
    }
    if (!(await this.passwords.verify(credential.passwordHash, currentPassword))) {
      return 'wrong_password';
    }
    const passwordHash = await this.passwords.hash(newPassword);
    await withUserContext(this.prisma, userId, async (tx) => {
      await tx.credential.update({
        where: { userId },
        data: { passwordHash, mustChangePassword: false, passwordChangedAt: new Date() },
        select: { userId: true },
      });
      await tx.session.updateMany({
        where: { userId, revokedAt: null, id: { not: keepSessionId } },
        data: { revokedAt: new Date(), revokedReason: 'password_changed' },
      });
    });
    return 'changed';
  }
}
