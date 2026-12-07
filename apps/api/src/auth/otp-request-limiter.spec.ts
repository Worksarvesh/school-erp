import { OTP_RESEND_COOLDOWN_SECONDS as APP_COOLDOWN } from '@school-erp/shared-types';
import {
  MAX_TRACKED_KEYS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OtpRequestLimiter,
} from './otp-request-limiter.js';

describe('OtpRequestLimiter', () => {
  const phone = '+919000010101';

  it('uses the same resend cooldown as the apps (40 seconds)', () => {
    expect(OTP_RESEND_COOLDOWN_SECONDS).toBe(APP_COOLDOWN);
    expect(OTP_RESEND_COOLDOWN_SECONDS).toBe(40);
  });

  it('refuses a resend at 39 s with the seconds left, and allows it at 40 s', () => {
    const limiter = new OtpRequestLimiter();
    expect(limiter.tryAcquire(phone, 0)).toBeNull();
    expect(limiter.tryAcquire(phone, 1_000)).toEqual({ reason: 'cooldown', retryAfterSeconds: 39 });
    expect(limiter.tryAcquire(phone, 39_000)).toEqual({ reason: 'cooldown', retryAfterSeconds: 1 });
    expect(limiter.tryAcquire(phone, 39_999)).toEqual({ reason: 'cooldown', retryAfterSeconds: 1 });
    expect(limiter.tryAcquire(phone, 40_000)).toBeNull();
  });

  it('allows five requests per 15 minutes, then resets as old ones age out', () => {
    const limiter = new OtpRequestLimiter();
    for (let i = 0; i < 5; i++) {
      expect(limiter.tryAcquire(phone, i * 60_000)).toBeNull();
    }
    expect(limiter.tryAcquire(phone, 5 * 60_000)).toEqual({
      reason: 'window',
      retryAfterSeconds: 10 * 60,
    });
    expect(limiter.tryAcquire(phone, 15 * 60_000 + 1)).toBeNull();
  });

  it('keeps numbers apart', () => {
    const limiter = new OtpRequestLimiter();
    expect(limiter.tryAcquire(phone, 0)).toBeNull();
    expect(limiter.tryAcquire('+919000010102', 0)).toBeNull();
  });

  it('stays capped when every tracked number is recent: the oldest number goes', () => {
    const limiter = new OtpRequestLimiter();
    expect(limiter.tryAcquire(phone, 0)).toBeNull();
    for (let i = 1; i < MAX_TRACKED_KEYS; i++) limiter.tryAcquire(`+91${i}`, 0);
    expect(limiter.tryAcquire('+919999999999', 1_000)).toBeNull();
    // The oldest number was dropped, so its 40-second cooldown is gone.
    expect(limiter.tryAcquire(phone, 1_000)).toBeNull();
    expect((limiter as unknown as { requests: Map<string, number[]> }).requests.size).toBe(
      MAX_TRACKED_KEYS,
    );
  });
});
