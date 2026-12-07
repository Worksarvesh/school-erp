import { z } from 'zod';

/** Username: small letters, numbers, "_" and "-" only, 4 to 30 characters (e.g. sch0001s0001). */
export const USERNAME_PATTERN = /^[a-z0-9_-]{4,30}$/;
export const PASSWORD_MIN_LENGTH = 8;
const SPECIAL_CHARACTER = /[^A-Za-z0-9\s]/;

/**
 * Student sign-in (frontend checks only; the server decides who may sign in).
 * Username: required, small letters, numbers, "_" or "-" only (no email, spaces or capitals).
 * Password: at least 8 characters, with a number and a special character, no spaces.
 */
export const studentLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'username.required')
    .superRefine((v, ctx) => {
      if (v === '') return;
      if (!USERNAME_PATTERN.test(v)) {
        ctx.addIssue({
          code: 'custom',
          message: 'username.format',
        });
      }
    }),
  password: z
    .string()
    .min(1, 'password.required')
    .superRefine((v, ctx) => {
      if (v === '') return;
      if (/\s/.test(v)) {
        ctx.addIssue({ code: 'custom', message: 'password.noSpaces' });
      } else if (v.length < PASSWORD_MIN_LENGTH) {
        ctx.addIssue({
          code: 'custom',
          message: 'password.minLength',
        });
      } else if (!/\d/.test(v)) {
        ctx.addIssue({ code: 'custom', message: 'password.number' });
      } else if (!SPECIAL_CHARACTER.test(v)) {
        ctx.addIssue({
          code: 'custom',
          message: 'password.special',
        });
      }
    }),
});
export type StudentLoginValues = z.infer<typeof studentLoginSchema>;

/** Indian mobile: 10 digits, starting 6-9. Spaces are ignored. */
export const INDIAN_MOBILE = /^[6-9]\d{9}$/;
export const normalizeMobile = (raw: string) => raw.replace(/\s+/g, '');

export const parentLoginSchema = z.object({
  mobile: z
    .string()
    .transform(normalizeMobile)
    .pipe(z.string().min(1, 'mobile.required').regex(INDIAN_MOBILE, 'mobile.invalid')),
});
export type ParentLoginValues = z.input<typeof parentLoginSchema>;

export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 30;
export const isCompleteOtp = (code: string) => new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code);

/** Formats a 10-digit mobile as "98765 43210" for display. */
export const formatMobile = (digits: string) =>
  digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;

/** First error per top-level field (a validation.json key; show it with useValidationText). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '');
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
