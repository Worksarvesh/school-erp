import { Injectable } from '@nestjs/common';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 5;
// Same value as OTP_RESEND_COOLDOWN_SECONDS in @school-erp/shared-types (the apps' resend timer);
// the spec fails if they differ. The API has no runtime dependency on workspace packages.
export const OTP_RESEND_COOLDOWN_SECONDS = 40;
const COOLDOWN_MS = OTP_RESEND_COOLDOWN_SECONDS * 1000;
export const MAX_TRACKED_KEYS = 50_000;

/** Why a request was refused, and in how many seconds the same number may ask again. */
export interface OtpRequestRefusal {
  reason: 'cooldown' | 'window';
  retryAfterSeconds: number;
}

/**
 * OTP requests per phone number, in memory (one API instance for now; Redis with several):
 * at most one every 40 seconds and five per 15 minutes. Counts unknown numbers too, so a 429
 * says nothing about whether an account exists. Wrong codes are capped per challenge in the DB.
 */
@Injectable()
export class OtpRequestLimiter {
  private readonly requests = new Map<string, number[]>();

  /** Records the request and returns null when allowed; otherwise why and for how long (429). */
  tryAcquire(phone: string, now = Date.now()): OtpRequestRefusal | null {
    const recent = this.recent(phone, now);
    const last = recent[recent.length - 1];
    const wait = (until: number) => Math.ceil((until - now) / 1000);
    if (recent.length >= MAX_PER_WINDOW) {
      return { reason: 'window', retryAfterSeconds: wait(recent[0]! + WINDOW_MS) };
    }
    if (last !== undefined && now - last < COOLDOWN_MS) {
      return { reason: 'cooldown', retryAfterSeconds: wait(last + COOLDOWN_MS) };
    }
    if (!this.requests.has(phone) && this.requests.size >= MAX_TRACKED_KEYS) {
      this.prune(now);
    }
    this.requests.set(phone, [...recent, now]);
    return null;
  }

  private recent(phone: string, now: number): number[] {
    return (this.requests.get(phone) ?? []).filter((t) => now - t < WINDOW_MS);
  }

  /** Drops keys with no recent entries; when none are old, the oldest key, so the map stays capped. */
  private prune(now: number): void {
    for (const key of this.requests.keys()) {
      if (this.recent(key, now).length === 0) {
        this.requests.delete(key);
      }
    }
    if (this.requests.size >= MAX_TRACKED_KEYS) {
      this.requests.delete(this.requests.keys().next().value!);
    }
  }
}
