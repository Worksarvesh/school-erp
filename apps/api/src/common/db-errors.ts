import { HttpStatus } from '@nestjs/common';
import { ApiException } from './errors.js';

function prismaCode(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

/** Postgres error code, whether it arrives raw (driver adapter) or wrapped by Prisma. */
function pgCode(error: unknown): string | undefined {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (typeof current === 'object' && current !== null && !seen.has(current)) {
    seen.add(current);
    const record = current as Record<string, unknown>;
    if (typeof record.code === 'string' && /^[0-9A-Z]{5}$/.test(record.code)) {
      return record.code;
    }
    current =
      record.cause ?? (record.meta as Record<string, unknown> | undefined)?.driverAdapterError;
  }
  return undefined;
}

/**
 * Turns the database's own checks into client errors with a safe message:
 * unique violation -> 409, foreign key (unknown or other-school reference) -> 400,
 * check violation -> 400, insufficient privilege -> 403. Anything else is rethrown (generic 500, logged with the request id).
 */
export function mapDbError(error: unknown, messages: { conflict?: string } = {}): never {
  const prisma = prismaCode(error);
  const pg = pgCode(error);
  if (prisma === 'P2002' || pg === '23505') {
    throw new ApiException(
      HttpStatus.CONFLICT,
      'conflict',
      messages.conflict ?? 'This already exists',
    );
  }
  if (prisma === 'P2003' || pg === '23503') {
    throw new ApiException(
      HttpStatus.BAD_REQUEST,
      'invalid_reference',
      'A referenced record does not exist in this school',
    );
  }
  if (prisma === 'P2004' || pg === '23514') {
    throw new ApiException(HttpStatus.BAD_REQUEST, 'invalid_value', 'A value is not allowed');
  }
  if (pg === '42501') {
    // A database permission check (school_actor_has_permission) refused the caller.
    throw new ApiException(
      HttpStatus.FORBIDDEN,
      'forbidden',
      'You do not have permission for this',
    );
  }
  if (prisma === 'P2025') {
    throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Not found');
  }
  throw error;
}

/** Runs `fn` and maps database constraint errors (see mapDbError). */
export async function dbCall<T>(
  fn: () => Promise<T>,
  messages?: { conflict?: string },
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiException) {
      throw error;
    }
    return mapDbError(error, messages);
  }
}
