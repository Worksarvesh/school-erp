import { z } from 'zod';

/** Username: small letters, numbers, "_" and "-" only, 4 to 30 characters (e.g. sch0001s0001). */
export const USERNAME_PATTERN = /^[a-z0-9_-]{4,30}$/;
/** New passwords: the API's minimum (apps/api password.service.ts PASSWORD_MIN_LENGTH). */
export const PASSWORD_MIN_LENGTH = 10;
const SPECIAL_CHARACTER = /[^A-Za-z0-9\s]/;

/**
 * Student sign-in (frontend checks only; the server decides who may sign in). Username: small
 * letters, numbers, "_" or "-". Password: any non-empty text without spaces, because the school's
 * temporary passwords are short (6 letters and digits); strength rules apply to new passwords.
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
    .refine((v) => !/\s/.test(v), 'password.noSpaces'),
});

/** The password a student chooses instead of the temporary one. */
export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, 'password.required')
      .superRefine((v, ctx) => {
        if (v === '') return;
        if (/\s/.test(v)) {
          ctx.addIssue({ code: 'custom', message: 'password.noSpaces' });
        } else if (v.length < PASSWORD_MIN_LENGTH) {
          ctx.addIssue({ code: 'custom', message: 'password.minLength' });
        } else if (!/\d/.test(v)) {
          ctx.addIssue({ code: 'custom', message: 'password.number' });
        } else if (!SPECIAL_CHARACTER.test(v)) {
          ctx.addIssue({ code: 'custom', message: 'password.special' });
        }
      }),
    confirm: z.string().min(1, 'password.required'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'password.mismatch' });
export type StudentLoginValues = z.infer<typeof studentLoginSchema>;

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
