import { parsePhoneNumberFromString } from 'libphonenumber-js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** School-issued username: school code + role code + number, any case (e.g. SCH0001TS0001). */
const USERNAME = /^sch[0-9]{4,}(s|a|vp|ts|nts)[0-9]{4,}$/i;

/** A school-issued username in its stored (lower-case) form, or null. */
export function normalizeUsername(raw: string): string | null {
  const value = raw.trim();
  return USERNAME.test(value) ? value.toLowerCase() : null;
}

/** How apps show a username: capitals, e.g. SCH0001TS0001. */
export const displayUsername = (username: string) => username.toUpperCase();

/**
 * Normalises a login identifier the way users.username / phone / email are stored:
 * username -> lower case; email -> trimmed lower case; phone -> E.164, Indian numbers assumed
 * without a country code. Returns null when it is none of these.
 */
export function normalizeIdentifier(raw: string): string | null {
  const value = raw.trim();
  const username = normalizeUsername(value);
  if (username) {
    return username;
  }
  if (value.includes('@')) {
    const email = value.toLowerCase();
    return EMAIL.test(email) ? email : null;
  }
  return normalizePhone(value);
}

/** Phone only (OTP login): E.164, Indian numbers assumed without a country code; else null. */
export function normalizePhone(raw: string): string | null {
  const value = raw.trim();
  if (value.includes('@')) {
    return null;
  }
  const phone = parsePhoneNumberFromString(value, 'IN');
  return phone?.isValid() ? phone.number : null;
}
