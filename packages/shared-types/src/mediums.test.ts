import { describe, expect, it } from 'vitest';
import { MEDIUM_LANGUAGES, MEDIUM_LANGUAGE_CODES, canBeSemiEnglish } from './mediums.js';

describe('medium languages', () => {
  it('has the 20 UDISE mediums with unique lowercase codes', () => {
    expect(MEDIUM_LANGUAGES).toHaveLength(20);
    expect(new Set(MEDIUM_LANGUAGE_CODES).size).toBe(20);
    for (const code of MEDIUM_LANGUAGE_CODES) {
      expect(code).toMatch(/^[a-z]+$/);
    }
  });

  it('allows semi-English for every language except English', () => {
    expect(canBeSemiEnglish('english')).toBe(false);
    expect(MEDIUM_LANGUAGE_CODES.filter(canBeSemiEnglish)).toHaveLength(19);
  });
});
