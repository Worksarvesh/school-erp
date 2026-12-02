/** Calendar dates ('YYYY-MM-DD') and times of day ('HH:MM') for Postgres date / time columns. */

export const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 'YYYY-MM-DD' -> Date at UTC midnight (what Prisma writes to a date column). */
export function toDbDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function fromDbDate(value: Date): string;
export function fromDbDate(value: Date | null): string | null;
export function fromDbDate(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

/** 'HH:MM' -> Date on 1970-01-01 UTC (what Prisma writes to a time column). */
export function toDbTime(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

export function fromDbTime(value: Date): string {
  return value.toISOString().slice(11, 16);
}

/** Today in India (the school's timezone) as 'YYYY-MM-DD'. */
export function todayInIndia(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}
