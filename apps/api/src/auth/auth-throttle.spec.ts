import { authSubject, ipAndSubjectTracker, ipTracker } from './auth-throttle.js';

describe('auth throttle keys', () => {
  it('keys login by the normalised identifier, so spellings of one account share a bucket', () => {
    expect(authSubject({ identifier: '+91 98765 43210' })).toBe(
      authSubject({ identifier: '9876543210' }),
    );
    expect(authSubject({ identifier: 'SCH0001TS0001' })).toBe('sch0001ts0001');
    expect(authSubject({ phone: '9876543210' })).toBe('+919876543210');
  });

  it('still counts identifiers it cannot parse, by their raw form', () => {
    expect(authSubject({ identifier: '  Nobody ' })).toBe('nobody');
  });

  it('keys refresh by the session id, never by the secret', () => {
    const sid = '0190f3c0-0000-7000-8000-000000000001';
    const key = authSubject({ refreshToken: `${sid}.${'a'.repeat(43)}` });
    expect(key).toBe(`session:${sid}`);
    expect(authSubject({ refreshToken: 'garbage' })).toBe('session:invalid');
  });

  it('has an empty subject for bodies without one', async () => {
    expect(authSubject(undefined)).toBe('');
    expect(authSubject({ identifier: 42 })).toBe('');
    await expect(ipAndSubjectTracker({ ip: '203.0.113.5', body: {} })).resolves.toBe(
      '203.0.113.5|',
    );
  });

  it('separates subjects on one IP but not the per-IP ceiling', async () => {
    const a = { ip: '203.0.113.5', body: { identifier: 'a@example.test' } };
    const b = { ip: '203.0.113.5', body: { identifier: 'b@example.test' } };
    expect(await ipAndSubjectTracker(a)).not.toBe(await ipAndSubjectTracker(b));
    expect(await ipTracker(a)).toBe(await ipTracker(b));
  });
});
