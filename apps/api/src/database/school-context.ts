import { isUuid } from '../common/uuid.js';
import { Prisma, type PrismaClient } from '../generated/prisma/client.js';
import { PlatformRole } from '../generated/prisma/enums.js';

type Setting = 'app.school_id' | 'app.user_id';
const PLATFORM_ROLES: string[] = Object.values(PlatformRole);

/**
 * Runs `fn` in one transaction with `app.school_id` set, so RLS policies see only that school.
 *
 * The setting is transaction-local (`set_config(..., true)`): it ends at COMMIT or ROLLBACK and
 * cannot leak to the next request that reuses this pooled connection. Never use plain `SET`.
 */
export function withSchoolContext<T>(
  prisma: PrismaClient,
  schoolId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withSetting(prisma, 'app.school_id', schoolId, fn);
}

/**
 * Moves an open `withSchoolContext` transaction to another school. Used only when the Principal
 * adds an Admin: the Admin's own school is created in the Principal's school context, then the
 * Admin account, membership and staff record are written in the new school's context, so all of it
 * commits or rolls back together. Transaction-local, like every setting here.
 */
export async function switchSchoolContext(
  tx: Prisma.TransactionClient,
  schoolId: string,
): Promise<void> {
  if (!isUuid(schoolId)) {
    throw new Error('app.school_id must be a UUID');
  }
  await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
}

/**
 * Runs `fn` in one transaction with `app.user_id` set and no school. RLS then shows only the
 * user's own row and memberships (for example, to list the schools a user can open).
 */
export function withUserContext<T>(
  prisma: PrismaClient,
  userId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withSetting(prisma, 'app.user_id', userId, fn);
}

/**
 * One read as `app.user_id` in a single round trip, instead of BEGIN + set_config + SELECT + COMMIT.
 * The setting is made in the same statement (transaction-local, so it ends with it) and the
 * LATERAL join runs `query` only after that setting exists, so RLS sees it. `query` must use the
 * user id as `c.uid` in a WHERE or JOIN condition that also names one of its own columns (for
 * example `WHERE user_id = c.uid`): that data dependency is what orders the two. A condition on
 * `c` alone gets pushed down and loses the ordering (the query then runs first and sees no user).
 * Reads only; writes use withUserContext.
 */
export function readAsUser<T>(
  prisma: PrismaClient,
  userId: string,
  query: Prisma.Sql,
): Promise<T[]> {
  if (!isUuid(userId)) {
    throw new Error('app.user_id must be a UUID');
  }
  return prisma.$queryRaw<T[]>`
    SELECT q.* FROM (SELECT set_config('app.user_id', ${userId}, true)::uuid AS uid OFFSET 0) c
    CROSS JOIN LATERAL (${query}) q`;
}

/**
 * Platform path (Verifier, Super Admin) after PlatformGuard has checked `platform_staff`:
 * `app.user_id` plus `app.platform_role`, which the platform RLS policies read. No school is set.
 */
export function withPlatformContext<T>(
  prisma: PrismaClient,
  userId: string,
  role: PlatformRole,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  if (!isUuid(userId) || !PLATFORM_ROLES.includes(role)) {
    throw new Error('platform context needs a user id and a platform role');
  }
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.user_id', ${userId}, true)`;
    await tx.$executeRaw`SELECT set_config('app.platform_role', ${role}, true)`;
    return fn(tx);
  });
}

async function withSetting<T>(
  prisma: PrismaClient,
  setting: Setting,
  id: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  if (!isUuid(id)) {
    throw new Error(`${setting} must be a UUID`);
  }
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config(${setting}, ${id}, true)`;
    return fn(tx);
  });
}
