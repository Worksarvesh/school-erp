/**
 * Seconds before a new OTP may be requested for the same number: the API refuses earlier
 * requests (429 otp_resend_too_soon) and the apps' resend timers start here. How long a code
 * stays valid is separate (the API's OTP_TTL_SECONDS).
 */
export const OTP_RESEND_COOLDOWN_SECONDS = 40;
