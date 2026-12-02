import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../common/errors.js';
import { uuidv7 } from '../common/uuid.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { UsernameKind } from '../generated/prisma/enums.js';
import type { PermissionKey } from '../tenancy/permissions.js';
import { displayUsername } from './identifier.js';
import { PasswordService } from './password.service.js';

/** A temporary password, hashed before the database transaction starts (argon2 is slow). */
export interface PreparedPassword {
  password: string;
  hash: string;
}

/** Shown to the issuer exactly once. Never logged, never stored in plain text. */
export interface IssuedCredentials {
  username: string;
  temporaryPassword: string;
}

/**
 * School-issued accounts (staff and students): username + temporary password. Owned by the auth
 * module. users and credentials are never writable from a school context, so the writes go through
 * the school_issue_account() / school_reset_password() SECURITY DEFINER functions, which re-check
 * the actor's permission in the database. Callers pass the transaction of their own school
 * context, so the account and the staff/student record are created or rolled back together.
 */
@Injectable()
export class AccountsService {
  constructor(private readonly passwords: PasswordService) {}

  /** A generated temporary password, or the one the issuer chose (already validated by the DTO). */
  async prepare(chosen?: string): Promise<PreparedPassword> {
    if (chosen) {
      return { password: chosen, hash: await this.passwords.hashIssued(chosen) };
    }
    const password = this.passwords.generateTemporary();
    return { password, hash: await this.passwords.hashTemporary(password) };
  }

  /** Creates the account; returns the new user id and the credentials to show once. */
  async issue(
    tx: Prisma.TransactionClient,
    input: {
      schoolId: string;
      actorUserId: string;
      kind: UsernameKind;
      fullName: string;
      permission: PermissionKey;
      prepared: PreparedPassword;
    },
  ): Promise<{ userId: string; credentials: IssuedCredentials }> {
    const userId = uuidv7();
    const rows = await tx.$queryRaw<{ username: string }[]>`
      SELECT school_issue_account(${userId}::uuid, ${input.kind}::username_kind, ${input.fullName},
        ${input.prepared.hash}, ${input.actorUserId}::uuid, ${input.permission}) AS username`;
    await tx.credentialIssuance.create({
      data: {
        schoolId: input.schoolId,
        userId,
        kind: 'initial',
        issuedBy: input.actorUserId,
      },
      select: { id: true },
    });
    return {
      userId,
      credentials: {
        username: displayUsername(rows[0]!.username),
        temporaryPassword: input.prepared.password,
      },
    };
  }

  /** New temporary password for an account of this school. 404 if it is not one. */
  async reset(
    tx: Prisma.TransactionClient,
    input: {
      schoolId: string;
      actorUserId: string;
      userId: string;
      permission: PermissionKey;
      prepared: PreparedPassword;
      reason?: string;
    },
  ): Promise<IssuedCredentials> {
    const rows = await tx.$queryRaw<{ username: string | null }[]>`
      SELECT school_reset_password(${input.userId}::uuid, ${input.prepared.hash},
        ${input.actorUserId}::uuid, ${input.permission}) AS username`;
    const username = rows[0]?.username;
    if (!username) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Account not found');
    }
    await tx.credentialIssuance.create({
      data: {
        schoolId: input.schoolId,
        userId: input.userId,
        kind: 'reset',
        issuedBy: input.actorUserId,
        reason: input.reason ?? null,
      },
      select: { id: true },
    });
    return { username: displayUsername(username), temporaryPassword: input.prepared.password };
  }
}
