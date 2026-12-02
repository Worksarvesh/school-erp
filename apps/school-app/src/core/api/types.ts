/** Shapes the API returns today (apps/api, slices 2A, 2B, 3A). */

export type ApiRole =
  | 'principal'
  | 'school_admin'
  | 'vice_principal'
  | 'teacher'
  | 'non_teaching_staff'
  | 'student'
  | 'parent'
  | 'office_clerk'
  | 'accountant'
  | 'other_staff';

export interface LoginResult {
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: { id: string; fullName: string };
  mustChangePassword: boolean;
  isNewUser?: boolean;
}

export interface MeSchool {
  schoolId: string;
  name: string;
  code: string;
  roles: ApiRole[];
  permissions: string[];
}

export interface Me {
  id: string;
  fullName: string;
  username: string | null;
  phone: string | null;
  email: string | null;
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  schools: MeSchool[];
}

export interface DirectorySchool {
  id: string;
  name: string;
  code: string;
  city: string | null;
  pinCode: string | null;
}

export interface VerificationRequest {
  id: string;
  schoolId: string | null;
  principalName: string;
  proposedName: string | null;
  proposedAddress: string | null;
  proposedPinCode: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  decidedAt: string | null;
  decisionReason: string | null;
  previousRequestId: string | null;
  submittedAt: string;
  school: { name: string; code: string } | null;
}

export interface AcademicYear {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  status: 'planned' | 'active' | 'closed';
}

export interface Timings {
  id: string;
  academicYearId: string;
  workingDays: number[];
  dayStart: string;
  dayEnd: string;
  periodMinutes: number;
  periodCount: number;
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: number;
  displayOrder: number;
  status: 'active' | 'inactive';
  subjectCount?: number;
}

export interface Section {
  id: string;
  academicYearId: string;
  classId: string;
  name: string;
  capacity: number | null;
  status: 'active' | 'inactive';
  className: string;
  grade: number;
  studentCount: number;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  status: 'active' | 'inactive';
}

export interface Designation {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  staffCount?: number;
}

export type StaffType = 'admin' | 'vice_principal' | 'teaching' | 'non_teaching';

export interface StaffMember {
  id: string;
  userId: string;
  fullName: string;
  staffType: StaffType;
  mobile: string | null;
  email: string | null;
  joiningDate: string | null;
  status: 'active' | 'inactive';
  designation: { id: string; name: string } | null;
  username: string | null;
  createdAt: string;
}

/** Colleague names without contact details (GET /staff-directory). */
export interface DirectoryStaff {
  id: string;
  fullName: string;
  staffType: StaffType;
  designation: string | null;
}

export interface Student {
  id: string;
  userId: string;
  fullName: string;
  admissionNumber: string;
  dateOfBirth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  status: 'admitted' | 'active' | 'inactive' | 'transferred';
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  admittedAt: string;
  username: string | null;
  enrollment: {
    id: string;
    academicYearId: string;
    sectionId: string;
    rollNumber: number | null;
    startedOn: string;
    className: string | null;
    sectionName: string | null;
    grade: number | null;
  } | null;
}

/** Returned once when an account is created or reset. Never stored or logged. */
export interface Credentials {
  username: string;
  temporaryPassword: string;
}

export interface Page<T> {
  items: T[];
  nextCursor?: string | null;
}
