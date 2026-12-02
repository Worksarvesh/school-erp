import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { withUserContext } from '../database/school-context.js';
import { PasswordService } from './password.service.js';

export type TemporaryPasswordChange = 'changed' | 'wrong_password' | 'not_temporary';

/** The auth module owns the `credentials` table (password hashes). */
@Injectable()
export class CredentialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  async verifyPassword(userId: string, password: string): Promise<boolean> {
    const credential = await withUserContext(this.prisma, userId, (tx) =>
      tx.credential.findUnique({ where: { userId }, select: { passwordHash: true } }),
    );
    return credential
      ? this.passwords.verify(credential.passwordHash, password)
      : this.passwords.verifyDummy(password);
  }

  /** True while the account still has a temporary password (first sign-in or after a reset). */
  async mustChangePassword(userId: string): Promise<boolean> {
    const credential = await withUserContext(this.prisma, userId, (tx) =>
      tx.credential.findUnique({ where: { userId }, select: { mustChangePassword: true } }),
    );
    return credential?.mustChangePassword ?? false;
  }

  /**
   * Replaces a temporary password with one the user chose. Only while must_change_password is
   * set: any other password change needs step-up verification (not built yet).
   */
  async changeTemporaryPassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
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
    await withUserContext(this.prisma, userId, (tx) =>
      tx.credential.update({
        where: { userId },
        data: { passwordHash, mustChangePassword: false, passwordChangedAt: new Date() },
        select: { userId: true },
      }),
    );
    return 'changed';
  }
}
