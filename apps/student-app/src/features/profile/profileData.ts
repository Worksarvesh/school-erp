import type { TFunction } from 'i18next';
import { classParts } from '@/api/account';
import type { StudentCard } from '@/api/types';
import type { OptionalProfile } from '@/state/session';
import { formatDisplayDate } from './progress';

/** API gender -> the profile.json key (keys match the mock's capitalised values). */
const GENDER_KEY = { male: 'gender.Male', female: 'gender.Female', other: 'gender.Other' } as const;

export type SectionId = 'personal' | 'parent' | 'contact' | 'academic' | 'safety';

/** Keys of the fields a student can edit (all optional). */
export type EditKey =
  | 'heightCm'
  | 'weightKg'
  | 'hobbies'
  | 'studentMobile'
  | 'email'
  | 'address'
  | 'emergencyContactName'
  | 'emergencyContactPhone'
  | 'bloodGroup';

export interface SectionField {
  label: string;
  /** Read-only value (school-controlled). */
  value?: string;
  /** Present when the student can edit this field. */
  edit?: EditKey;
}

export interface SectionDef {
  id: SectionId;
  title: string;
  /** Short note shown under the title. */
  note: string;
  fields: SectionField[];
}

/** Values for the Profile header card (GET /v1/me/student). */
export function profileSummary(card: StudentCard, t: TFunction<'profile'>) {
  const c = classParts(card);
  return {
    fullName: card.fullName,
    academicYear: c.academicYear,
    classLabel: c.className
      ? t(c.pre ? 'summary.classPre' : 'summary.class', {
          className: c.className,
          section: c.section,
        })
      : '',
    rollLabel: c.rollNumber !== null ? t('summary.roll', { roll: c.rollNumber }) : '',
  };
}

/**
 * The Profile sections, in menu order. School records (including the guardian contact) are
 * read-only; the editable fields are kept on this device only (no API for them yet).
 */
export function profileSections(
  card: StudentCard,
  t: TFunction<'profile'>,
  months: readonly string[],
): SectionDef[] {
  const dash = (v: string | null | undefined) => (v && v.trim() !== '' ? v : t('notRecorded'));
  const c = classParts(card);
  return [
    {
      id: 'personal',
      title: t('sections.personal.title'),
      note: t('sections.personal.note'),
      fields: [
        { label: t('fields.fullName'), value: card.fullName },
        { label: t('fields.admissionNumber'), value: card.admissionNumber },
        {
          label: t('fields.dateOfBirth'),
          value: card.dateOfBirth
            ? formatDisplayDate(card.dateOfBirth.slice(0, 10), months)
            : t('notRecorded'),
        },
        {
          label: t('fields.gender'),
          value: card.gender ? t(GENDER_KEY[card.gender]) : t('notRecorded'),
        },
        { label: t('fields.heightCm'), edit: 'heightCm' },
        { label: t('fields.weightKg'), edit: 'weightKg' },
        { label: t('fields.hobbies'), edit: 'hobbies' },
      ],
    },
    {
      id: 'parent',
      title: t('sections.parent.title'),
      note: t('sections.parent.note'),
      fields: [
        { label: t('fields.guardianName'), value: dash(card.guardianName) },
        { label: t('fields.guardianPhone'), value: dash(card.guardianPhone) },
        {
          label: t('fields.relation'),
          value: card.guardianRelation ? t(`relation.${card.guardianRelation}`) : t('notRecorded'),
        },
      ],
    },
    {
      id: 'contact',
      title: t('sections.contact.title'),
      note: t('sections.contact.note'),
      fields: [
        { label: t('fields.studentMobile'), edit: 'studentMobile' },
        { label: t('fields.email'), edit: 'email' },
        { label: t('fields.address'), edit: 'address' },
      ],
    },
    {
      id: 'academic',
      title: t('sections.academic.title'),
      note: t('sections.academic.note'),
      fields: [
        { label: t('fields.school'), value: card.school.name },
        { label: t('fields.academicYear'), value: dash(c.academicYear) },
        { label: t('fields.class'), value: dash(c.className) },
        { label: t('fields.section'), value: dash(c.section) },
        { label: t('fields.rollNumber'), value: dash(c.rollNumber?.toString()) },
      ],
    },
    {
      id: 'safety',
      title: t('sections.safety.title'),
      note: t('sections.safety.note'),
      fields: [
        { label: t('fields.emergencyName'), edit: 'emergencyContactName' },
        { label: t('fields.emergencyMobile'), edit: 'emergencyContactPhone' },
        { label: t('fields.bloodGroup'), edit: 'bloodGroup' },
      ],
    },
  ];
}

/** Current value of an editable field as text for an input. */
export function editValue(saved: OptionalProfile, key: EditKey): string {
  const s = saved[key];
  return s !== undefined && s !== null ? String(s) : '';
}
