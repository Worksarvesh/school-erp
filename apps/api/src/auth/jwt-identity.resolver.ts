import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../database/prisma.service.js';
import { AccessTokenService } from './access-token.service.js';
import { IdentityResolver, type SignedInIdentity } from './identity.js';

/**
 * Reads `Authorization: Bearer <access token>` and accepts it only while its session is live: not
 * revoked, not expired, and its user active (auth_session_active(), one primary-key lookup). The
 * same statement says whether the account must still replace a temporary password
 * (auth_session_must_change_password()). The answer is kept on the request only, so the several
 * guards of one request cost one round trip and a revoked session fails on the very next request.
 * Memberships are still checked per school route by SchoolAccessGuard.
 */
@Injectable()
export class JwtIdentityResolver extends IdentityResolver {
  private readonly resolved = new WeakMap<Request, Promise<SignedInIdentity | null>>();

  constructor(
    private readonly tokens: AccessTokenService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  resolve(request: Request): Promise<SignedInIdentity | null> {
    let identity = this.resolved.get(request);
    if (!identity) {
      identity = this.check(request);
      this.resolved.set(request, identity);
    }
    return identity;
  }

  private async check(request: Request): Promise<SignedInIdentity | null> {
    const header = request.header('authorization') ?? '';
    const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(header);
    const identity = match ? await this.tokens.verify(match[1]!) : null;
    if (!identity) {
      return null;
    }
    const rows = await this.prisma.$queryRaw<{ active: boolean; must_change: boolean }[]>`
      SELECT auth_session_active(${identity.sessionId}::uuid, ${identity.userId}::uuid) AS active,
        auth_session_must_change_password(${identity.sessionId}::uuid, ${identity.userId}::uuid)
          AS must_change`;
    const row = rows[0];
    return row?.active ? { ...identity, mustChangePassword: row.must_change } : null;
  }
}
