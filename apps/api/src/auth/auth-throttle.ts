import type { Request } from 'express';
import { normalizeIdentifier } from './identifier.js';
import { parseRefreshToken } from './refresh-token.js';

/** Who a public auth request is about: the login identifier, the OTP phone or the refresh session. */
export function authSubject(body: unknown): string {
  if (typeof body !== 'object' || body === null) return '';
  const { identifier, phone, refreshToken } = body as Record<string, unknown>;
  const typed =
    typeof identifier === 'string' ? identifier : typeof phone === 'string' ? phone : null;
  if (typed !== null) {
    // Same key for "+91 98…" and "98…"; anything unparseable is still counted, by its raw form.
    return normalizeIdentifier(typed) ?? typed.trim().toLowerCase().slice(0, 254);
  }
  if (typeof refreshToken === 'string') {
    return `session:${parseRefreshToken(refreshToken)?.sessionId ?? 'invalid'}`;
  }
  return '';
}

/**
 * Per IP and subject: one school's shared NAT address is not one bucket for all of its staff, yet
 * hammering one account from one address is still limited.
 */
export const ipAndSubjectTracker = (req: Record<string, unknown>): Promise<string> =>
  Promise.resolve(`${String((req as unknown as Request).ip)}|${authSubject(req.body)}`);

/** Per IP only: the ceiling for one address across every subject (password spraying). */
export const ipTracker = (req: Record<string, unknown>): Promise<string> =>
  Promise.resolve(String((req as unknown as Request).ip));
