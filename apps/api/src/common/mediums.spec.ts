import * as shared from '@school-erp/shared-types';
import { describe, expect, it } from 'vitest';
import * as api from './mediums.js';

// The API keeps its own copy (it never loads workspace packages at runtime): it must stay equal to
// the shared list the apps use.
describe('API copy of the medium lists', () => {
  it('matches @school-erp/shared-types', () => {
    expect(api.MEDIUM_LANGUAGES).toEqual(shared.MEDIUM_LANGUAGES);
    expect(api.MEDIUM_LANGUAGE_CODES).toEqual(shared.MEDIUM_LANGUAGE_CODES);
    expect(api.SCHOOL_BOARDS).toEqual(shared.SCHOOL_BOARDS);
    expect(api.BOARD_STATES).toEqual(shared.BOARD_STATES);
    expect(api.MINORITY_STATUSES).toEqual(shared.MINORITY_STATUSES);
    for (const m of shared.MEDIUM_LANGUAGES) {
      expect([m.code, api.canBeSemiEnglish(m.code)]).toEqual([
        m.code,
        shared.canBeSemiEnglish(m.code),
      ]);
    }
  });
});
