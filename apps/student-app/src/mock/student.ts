/**
 * MOCK DATA for the screens that are not on the API yet (src/config/mock-data.ts). Home, Profile
 * and Syllabus read the real student record (GET /v1/me/student) instead.
 */

export type Gender = 'Male' | 'Female' | 'Other';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

/**
 * Mock switches for demoing edge cases. Change a value and reload the app.
 * - parentMobileMissing: the school has no parent mobile on record, so the profile-completion
 *   screen lets the student enter one, marked "Pending confirmation by school".
 */
export const MOCK_FLAGS: { parentMobileMissing: boolean } = {
  parentMobileMissing: false,
};

const REGISTERED_PARENT_MOBILE = '9876543210';
const PARENT_NAME = 'Mr. Suresh Patil';

/** Mother's mobile, 10 digits without +91 (shown on Profile > Parent & Guardian). */
export const MOCK_MOTHER_MOBILE = '9876501234';

export interface MockStudent {
  id: string;
  /** School-issued username (approved format sch0001s0001). */
  username: string;
  firstName: string;
  fullName: string;
  className: string;
  section: string;
  rollNumber: number;
  schoolName: string;
  academicYear: string;
  /** School-controlled, read-only in the app (approved V1 rules). */
  gender: Gender;
  /** ISO date (yyyy-mm-dd). */
  dateOfBirth: string;
  parent: {
    name: string;
    /** Registered parent mobile, 10 digits without the +91 prefix. Empty when the school has none. */
    mobile: string;
  };
  unreadNotices: number;
  heroSubtitle: string;
}

/** The signed-in student (student mode), and the first linked child in parent mode. */
export const mockStudent: MockStudent = {
  id: 'child-001',
  username: 'sch0001s0014',
  firstName: 'Truptil',
  fullName: 'Truptil Patil',
  className: '7',
  section: 'A',
  rollNumber: 14,
  schoolName: 'St. Joseph High School',
  academicYear: '2026-27',
  gender: 'Male',
  dateOfBirth: '2014-03-12',
  parent: {
    name: PARENT_NAME,
    mobile: MOCK_FLAGS.parentMobileMissing ? '' : REGISTERED_PARENT_MOBILE,
  },
  unreadNotices: 2,
  heroSubtitle: 'Assignments, notices and upcoming exams, all in one place.',
};
