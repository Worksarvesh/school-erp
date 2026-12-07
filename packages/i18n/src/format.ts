import type { Language } from './config.js';

// Latin digits in every language: roll numbers, marks and usernames must read the same everywhere
// (mr-IN would otherwise default to Devanagari digits).
const locale = (lang: Language) => `${lang}-IN-u-nu-latn`;

/** 'YYYY-MM-DD' is a calendar date, not UTC midnight: parse it as local so it never shifts a day. */
function toDate(value: Date | string | number): Date {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y!, m! - 1, d!);
  }
  return new Date(value);
}

export function formatDate(
  value: Date | string | number,
  lang: Language,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
): string {
  return new Intl.DateTimeFormat(locale(lang), { numberingSystem: 'latn', ...options }).format(
    toDate(value),
  );
}

export function formatTime(
  value: Date | string | number,
  lang: Language,
  options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' },
): string {
  return formatDate(value, lang, options);
}

export function formatNumber(
  value: number,
  lang: Language,
  options: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(locale(lang), { numberingSystem: 'latn', ...options }).format(value);
}

// Names for English come from en-US: en-IN shortens September to "Sept", which would change the
// approved English screens ("Sep").
const nameLocale = (lang: Language) => (lang === 'en' ? 'en-US' : `${lang}-IN`);

/** January..December in the language. */
export function monthNames(lang: Language, width: 'long' | 'short' = 'long'): string[] {
  const f = new Intl.DateTimeFormat(nameLocale(lang), { month: width });
  return Array.from({ length: 12 }, (_, i) => f.format(new Date(2026, i, 1)));
}

/** Sunday..Saturday in the language. */
export function weekdayNames(
  lang: Language,
  width: 'long' | 'short' | 'narrow' = 'short',
): string[] {
  const f = new Intl.DateTimeFormat(nameLocale(lang), { weekday: width });
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2026, 1, 1 + i))); // 1 Feb 2026 is a Sunday
}
