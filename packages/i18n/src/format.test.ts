import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber, formatTime, monthNames, weekdayNames } from './format.js';

describe('format', () => {
  it('keeps Latin digits in Marathi and Hindi', () => {
    expect(formatNumber(1234567, 'mr')).toBe('12,34,567');
    expect(formatNumber(1234567, 'hi')).toBe('12,34,567');
    expect(formatDate('2026-12-05', 'mr')).toMatch(/^5 .+ 2026$/);
  });

  it('names months in the selected language', () => {
    const opts = { month: 'long' } as const;
    expect(formatDate('2026-12-05', 'en', opts)).toBe('December');
    expect(formatDate('2026-12-05', 'hi', opts)).toBe('दिसंबर');
    expect(formatDate('2026-12-05', 'mr', opts)).toBe('डिसेंबर');
  });

  it('never shifts a YYYY-MM-DD date by a day', () => {
    expect(formatDate('2026-01-01', 'en', { day: 'numeric' })).toBe('1');
  });

  it('formats time with Latin digits', () => {
    expect(formatTime(new Date(2026, 0, 1, 9, 5), 'mr')).toMatch(/9:05/);
  });

  it('keeps the English names of the approved design, and names months and days in hi and mr', () => {
    expect(monthNames('en', 'short')[8]).toBe('Sep');
    expect(monthNames('en')[0]).toBe('January');
    expect(weekdayNames('en')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(monthNames('hi')[0]).toBe('जनवरी');
    expect(monthNames('mr')[11]).toBe('डिसेंबर');
    expect(weekdayNames('hi', 'long')[0]).toBe('रविवार');
  });
});
