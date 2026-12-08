import { describe, expect, it } from 'vitest';
import { MEDIUM_LANGUAGES } from '@school-erp/shared-types';
import { resources } from './index.js';

// Devanagari letters, signs, spaces, hyphens and the zero-width (non-)joiners.
const DEVANAGARI = /^(?:[\u0900-\u097F\s-]|\u200C|\u200D)+$/u;

// Medium (language) names are a fixed list, not school data: every one has a translation.
describe('medium language names', () => {
  it('en names every shared medium language exactly as the shared list does', () => {
    for (const m of MEDIUM_LANGUAGES) {
      expect(resources.en.languages.names[m.code]).toBe(m.name);
    }
    expect(Object.keys(resources.en.languages.names)).toEqual(MEDIUM_LANGUAGES.map((m) => m.code));
  });

  it.each(['hi', 'mr'] as const)('%s has every name and "Semi-English" in Devanagari', (lang) => {
    const l = resources[lang].languages;
    for (const m of MEDIUM_LANGUAGES) {
      expect([m.code, l.names[m.code]]).toEqual([m.code, expect.stringMatching(DEVANAGARI)]);
    }
    expect(l.semiEnglish).toMatch(DEVANAGARI);
  });
});
