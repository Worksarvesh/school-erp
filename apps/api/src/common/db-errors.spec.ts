import { HttpStatus } from '@nestjs/common';
import { mapDbError } from './db-errors.js';
import { ApiException } from './errors.js';

describe('mapDbError', () => {
  it('maps insufficient_privilege (42501) from a database permission check to 403', () => {
    const wrapped = new Error('query failed', { cause: { code: '42501' } }); // driver adapter shape
    for (const error of [{ code: '42501' }, wrapped]) {
      let thrown: unknown;
      try {
        mapDbError(error);
      } catch (e) {
        thrown = e;
      }
      expect(thrown).toBeInstanceOf(ApiException);
      expect((thrown as ApiException).getStatus()).toBe(HttpStatus.FORBIDDEN);
    }
  });

  it('still rethrows what it does not know', () => {
    const error = new Error('boom');
    expect(() => mapDbError(error)).toThrow(error);
  });
});
