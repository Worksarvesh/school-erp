import { z } from 'zod';
import type { BloodGroup, MockStudent } from '@/mock/student';
import { BLOOD_GROUPS } from '@/mock/student';

export const HEIGHT_MIN_CM = 50;
export const HEIGHT_MAX_CM = 250;
export const WEIGHT_MIN_KG = 5;
export const WEIGHT_MAX_KG = 250;
/** Values for the {{placeholders}} of the profile validation messages. */
export const PROFILE_LIMITS = {
  heightMin: HEIGHT_MIN_CM,
  heightMax: HEIGHT_MAX_CM,
  weightMin: WEIGHT_MIN_KG,
  weightMax: WEIGHT_MAX_KG,
};

/** Messages are validation.json keys; show them with useValidationText(key, PROFILE_LIMITS). */

/** Optional fields the student may fill. Empty is always valid: these never block saving. */
export const optionalProfileSchema = z.object({
  height: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{2,3}$/.test(v), 'profile.heightFormat')
    .refine(
      (v) => v === '' || (Number(v) >= HEIGHT_MIN_CM && Number(v) <= HEIGHT_MAX_CM),
      'profile.heightRange',
    ),
  weight: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{1,3}$/.test(v), 'profile.weightFormat')
    .refine(
      (v) => v === '' || (Number(v) >= WEIGHT_MIN_KG && Number(v) <= WEIGHT_MAX_KG),
      'profile.weightRange',
    ),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  studentMobile: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[6-9]\d{9}$/.test(v), 'mobile.invalid'),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'profile.email'),
  address: z.string().trim().max(250, 'profile.addressTooLong'),
  emergencyContactName: z.string().trim().max(80, 'profile.nameTooLong'),
  emergencyContactPhone: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[6-9]\d{9}$/.test(v), 'mobile.invalid'),
  hobbies: z.string().trim().max(200, 'profile.hobbiesTooLong'),
});
export type OptionalProfileValues = z.infer<typeof optionalProfileSchema>;

/** School-controlled fields (read-only in the app); each counts as complete when the school has it. */
export function schoolRecordFields(student: MockStudent) {
  return [
    student.parent.name,
    student.parent.mobile,
    student.gender,
    student.dateOfBirth,
    `${student.className}${student.section}${student.rollNumber}`,
  ];
}

/**
 * Live profile completion: filled school records plus filled optional fields, over all fields.
 * With every school record present and all optional fields empty this is 5 / 14 = 36 %.
 */
export function profileCompletion(
  student: MockStudent,
  optional: {
    height?: string;
    weight?: string;
    bloodGroup?: BloodGroup;
    studentMobile?: string;
    email?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    hobbies?: string;
  },
): number {
  const school = schoolRecordFields(student);
  const schoolFilled = school.filter((v) => v.trim() !== '').length;
  const optionalFilled = [
    optional.height?.trim(),
    optional.weight?.trim(),
    optional.bloodGroup,
    optional.studentMobile?.trim(),
    optional.email?.trim(),
    optional.address?.trim(),
    optional.emergencyContactName?.trim(),
    optional.emergencyContactPhone?.trim(),
    optional.hobbies?.trim(),
  ].filter(Boolean).length;
  const total = school.length + 9;
  return Math.round(((schoolFilled + optionalFilled) / total) * 100);
}

/** "2014-03-12" -> "12 Mar 2014", with the short month names of the UI language (useFormat). */
export function formatDisplayDate(iso: string, months: readonly string[]): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const [, year, month, day] = match;
  return `${Number(day)} ${months[Number(month) - 1] ?? ''} ${year}`;
}

/** Student age window for the date-of-birth calendar (4 to 25 years old, as of today). */
export function dobRange(today: Date = new Date()): { min: string; max: string } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = today.getFullYear();
  const m = pad(today.getMonth() + 1);
  const d = pad(today.getDate());
  return { min: `${y - 25}-${m}-${d}`, max: `${y - 4}-${m}-${d}` };
}

export const PARENT_NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]{1,59}$/;

/** Frontend checks for the required fields on the profile-completion screen. */
export function validateRequiredProfile(values: {
  parentName: string;
  parentMobile: string;
  gender: string | undefined;
  dateOfBirth: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = values.parentName.trim();
  if (!name) errors.parentName = 'profile.parentNameRequired';
  else if (!PARENT_NAME_PATTERN.test(name)) errors.parentName = 'profile.nameLetters';

  if (!values.parentMobile) errors.parentMobile = 'profile.parentMobileRequired';
  else if (!/^\d{10}$/.test(values.parentMobile)) errors.parentMobile = 'profile.mobileDigits';
  else if (!/^[6-9]/.test(values.parentMobile)) errors.parentMobile = 'profile.mobileStart';

  if (!values.gender) errors.gender = 'profile.genderRequired';

  if (!values.dateOfBirth) errors.dateOfBirth = 'profile.dobRequired';
  else {
    const { min, max } = dobRange();
    if (values.dateOfBirth < min || values.dateOfBirth > max)
      errors.dateOfBirth = 'profile.dobInvalid';
  }
  return errors;
}

export type ParentGuardianKey =
  'parentName' | 'parentMobile' | 'motherName' | 'motherMobile' | 'guardianName' | 'guardianMobile';

const PAIRS: readonly {
  name: ParentGuardianKey;
  mobile: ParentGuardianKey;
  who: 'parent' | 'mother' | 'guardian';
}[] = [
  { name: 'parentName', mobile: 'parentMobile', who: 'parent' },
  { name: 'motherName', mobile: 'motherMobile', who: 'mother' },
  { name: 'guardianName', mobile: 'guardianMobile', who: 'guardian' },
];

/**
 * Frontend checks for the Parent & Guardian screen. A name and its mobile number go together, and
 * at least one such pair (parent, mother or guardian) is mandatory. The `form` key carries the
 * "add at least one" message.
 */
export function validateParentGuardian(
  values: Record<ParentGuardianKey, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  let complete = 0;
  for (const pair of PAIRS) {
    const name = values[pair.name].trim();
    const mobile = values[pair.mobile];
    let ok = true;
    if (name && !PARENT_NAME_PATTERN.test(name)) {
      errors[pair.name] = 'profile.nameLetters';
      ok = false;
    }
    if (mobile) {
      if (!/^\d{10}$/.test(mobile)) errors[pair.mobile] = 'profile.mobileDigits';
      else if (!/^[6-9]/.test(mobile)) errors[pair.mobile] = 'profile.mobileStart';
      if (errors[pair.mobile]) ok = false;
    }
    if (name && !mobile) {
      errors[pair.mobile] = `profile.mobileFor.${pair.who}`;
      ok = false;
    }
    if (mobile && !name) {
      errors[pair.name] = `profile.nameFor.${pair.who}`;
      ok = false;
    }
    if (ok && name && mobile) complete += 1;
  }
  if (complete === 0 && Object.keys(errors).length === 0) {
    errors.form = 'profile.atLeastOnePair';
  }
  return errors;
}
