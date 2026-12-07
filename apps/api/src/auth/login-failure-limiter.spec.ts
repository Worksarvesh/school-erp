import type { AppConfig } from '../config/app-config.js';
import { LoginFailureLimiter, MAX_TRACKED_KEYS } from './login-failure-limiter.js';

const limiter = () => new LoginFailureLimiter({ loginFailuresPerWindow: 3 } as AppConfig);
const MINUTE = 60_000;

describe('LoginFailureLimiter', () => {
  it('blocks after the limit within 15 minutes, per key', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('+919000000001', 0);
    expect(l.isBlocked('+919000000001', MINUTE)).toBe(true);
    expect(l.isBlocked('+919000000002', MINUTE)).toBe(false);
  });

  it('lets old failures age out (no permanent lockout)', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('k', 0);
    expect(l.isBlocked('k', 15 * MINUTE)).toBe(false);
  });

  it('clears the count after a success', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('k', 0);
    l.reset('k');
    expect(l.isBlocked('k', MINUTE)).toBe(false);
  });

  it('stays capped when every tracked key is recent: the oldest key goes', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('oldest', 0);
    for (let i = 1; i < MAX_TRACKED_KEYS; i++) l.recordFailure(`k${i}`, 0);
    l.recordFailure('newest', MINUTE);
    expect(l.isBlocked('oldest', MINUTE)).toBe(false);
    for (let i = 0; i < 2; i++) l.recordFailure('newest', MINUTE);
    expect(l.isBlocked('newest', MINUTE)).toBe(true);
    expect((l as unknown as { failures: Map<string, number[]> }).failures.size).toBe(
      MAX_TRACKED_KEYS,
    );
  });
});
