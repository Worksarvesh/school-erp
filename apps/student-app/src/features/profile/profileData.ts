import type { TFunction } from 'i18next';
import { mockStudentRecord } from '../../core/mocks/fixtures';
import type { OptionalProfile } from '@/state/session';
import { MOCK_MOTHER_MOBILE, mockStudent } from '@/mock/student';
import { formatDisplayDate } from './progress';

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

const record = mockStudentRecord;

/** Values for the Profile header card, with anything saved on the device taking priority. */
export function profileSummary(saved: OptionalProfile, t: TFunction<'profile'>) {
  return {
    fullName: mockStudent.fullName,
    academicYear: mockStudent.academicYear,
    classLabel: t('summary.class', {
      className: mockStudent.className,
      section: mockStudent.section,
    }),
    rollLabel: t('summary.roll', { roll: mockStudent.rollNumber }),
    gender: saved.gender ?? mockStudent.gender,
  };
}

/** The five Profile sections, in menu order. School-controlled fields are read-only. */
export function profileSections(
  saved: OptionalProfile,
  t: TFunction<'profile'>,
  months: readonly string[],
): SectionDef[] {
  const dash = (v: string | null | undefined) => (v && v.trim() !== '' ? v : t('notRecorded'));
  const mobile = saved.parentMobile ?? mockStudent.parent.mobile;
  return [
    {
      id: 'personal',
      title: t('sections.personal.title'),
      note: t('sections.personal.note'),
      fields: [
        { label: t('fields.fullName'), value: record.fullName },
        { label: t('fields.admissionNumber'), value: record.admissionNumber },
        {
          label: t('fields.dateOfBirth'),
          value: formatDisplayDate(saved.dateOfBirth ?? mockStudent.dateOfBirth, months),
        },
        { label: t('fields.gender'), value: t(`gender.${saved.gender ?? mockStudent.gender}`) },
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
        { label: t('fields.fatherName'), value: dash(saved.parentName ?? record.fatherName) },
        { label: t('fields.fatherPhone'), value: mobile ? `+91 ${mobile}` : t('notRecorded') },
        { label: t('fields.motherName'), value: dash(record.motherName) },
        { label: t('fields.motherPhone'), value: `+91 ${MOCK_MOTHER_MOBILE}` },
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
        { label: t('fields.school'), value: mockStudent.schoolName },
        { label: t('fields.academicYear'), value: mockStudent.academicYear },
        { label: t('fields.class'), value: mockStudent.className },
        { label: t('fields.section'), value: mockStudent.section },
        { label: t('fields.rollNumber'), value: String(mockStudent.rollNumber) },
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
  const fromRecord: Record<EditKey, string> = {
    heightCm: record.heightCm ? String(record.heightCm) : '',
    weightKg: record.weightKg ? String(record.weightKg) : '',
    hobbies: record.hobbies ?? '',
    studentMobile: record.studentMobile ?? '',
    email: record.email ?? '',
    address: record.address ?? '',
    emergencyContactName: record.emergencyContactName ?? '',
    emergencyContactPhone: record.emergencyContactPhone ?? '',
    bloodGroup: record.bloodGroup ?? '',
  };
  const s = saved[key];
  return s !== undefined && s !== null ? String(s) : fromRecord[key];
}
