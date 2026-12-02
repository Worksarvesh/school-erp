import { useAuthStore } from '@school-erp/mobile-core';
import { http, school } from './http';
import { API_ROUTES } from './school-path';
import type {
  AcademicYear,
  Credentials,
  Designation,
  DirectoryStaff,
  DirectorySchool,
  LoginResult,
  Me,
  Page,
  SchoolClass,
  Section,
  StaffMember,
  StaffType,
  Student,
  Subject,
  Timings,
  VerificationRequest,
} from './types';

const DEVICE = 'School app';

/** Saves the tokens of a successful sign-in (the shared auth store expects this shape). */
export async function storeTokens(r: LoginResult): Promise<void> {
  await useAuthStore.getState().setSession({
    tokens: {
      accessToken: r.accessToken,
      refreshToken: r.refreshToken,
      // Refresh tokens are `<session id>.<secret>`.
      sessionId: r.refreshToken.split('.')[0] ?? '',
      expiresIn: r.accessTokenExpiresIn,
    },
    user: { id: r.user.id, fullName: r.user.fullName, roles: [] },
  });
}

export const authApi = {
  login: (identifier: string, password: string) =>
    http.post<LoginResult>(API_ROUTES.login, { identifier, password, deviceName: DEVICE }),
  requestOtp: (phone: string) =>
    http.post<{ expiresInSeconds: number }>(API_ROUTES.otpRequest, { phone }),
  verifyOtp: (phone: string, code: string) =>
    http.post<LoginResult>(API_ROUTES.otpVerify, { phone, code, deviceName: DEVICE }),
  me: () => http.get<Me>(API_ROUTES.me),
  changePassword: (currentPassword: string, newPassword: string) =>
    http.post<void>(API_ROUTES.changePassword, { currentPassword, newPassword }),
  logout: () => http.post<void>(API_ROUTES.logout),
  searchSchools: (q: string) =>
    http.get<Page<DirectorySchool>>(API_ROUTES.schoolDirectory, { q, limit: 20 }),
  myVerificationRequests: () =>
    http.get<Page<VerificationRequest>>(API_ROUTES.myVerificationRequests),
  submitVerification: (body: {
    principalName: string;
    schoolId?: string;
    proposedName?: string;
    proposedAddress?: string;
    proposedPinCode?: string;
    previousRequestId?: string;
  }) => http.post<VerificationRequest>(API_ROUTES.myVerificationRequests, body),
};

export const academicsApi = (schoolId: string) => {
  const s = school(schoolId);
  return {
    years: () => s.get<Page<AcademicYear>>('academic-years'),
    createYear: (b: {
      name: string;
      startsOn: string;
      endsOn: string;
      status?: AcademicYear['status'];
    }) => s.post<AcademicYear>('academic-years', b),
    updateYear: (
      id: string,
      b: Partial<Pick<AcademicYear, 'name' | 'startsOn' | 'endsOn' | 'status'>>,
    ) => s.patch<AcademicYear>(`academic-years/${id}`, b),
    timings: (yearId: string) => s.get<Timings>(`academic-years/${yearId}/timings`),
    saveTimings: (yearId: string, b: Omit<Timings, 'id' | 'academicYearId'>) =>
      s.put<Timings>(`academic-years/${yearId}/timings`, b),
    classes: () => s.get<Page<SchoolClass>>('classes'),
    createClass: (b: { name: string; grade: number }) => s.post<SchoolClass>('classes', b),
    bulkClasses: (b: {
      academicYearId: string;
      classes: { name: string; grade: number }[];
      sectionNames: string[];
    }) => s.post<{ classesCreated: number; sectionsCreated: number }>('classes/bulk', b),
    updateClass: (id: string, b: Partial<Pick<SchoolClass, 'name' | 'status' | 'displayOrder'>>) =>
      s.patch<SchoolClass>(`classes/${id}`, b),
    classSubjects: (classId: string) => s.get<Page<Subject>>(`classes/${classId}/subjects`),
    setClassSubjects: (classId: string, subjectIds: string[]) =>
      s.put<Page<Subject>>(`classes/${classId}/subjects`, { subjectIds }),
    sections: (q: { academicYearId?: string; classId?: string } = {}) =>
      s.get<Page<Section>>('sections', q),
    createSection: (b: {
      academicYearId: string;
      classId: string;
      name: string;
      capacity?: number;
    }) => s.post<Section>('sections', b),
    updateSection: (
      id: string,
      b: { name?: string; capacity?: number; status?: 'active' | 'inactive' },
    ) => s.patch<Section>(`sections/${id}`, b),
    subjects: () => s.get<Page<Subject>>('subjects'),
    createSubject: (b: { name: string; code: string }) => s.post<Subject>('subjects', b),
    updateSubject: (id: string, b: { name?: string; status?: 'active' | 'inactive' }) =>
      s.patch<Subject>(`subjects/${id}`, b),
  };
};

export interface StaffInput {
  fullName: string;
  staffType: StaffType;
  designationId?: string;
  mobile?: string;
  email?: string;
  joiningDate?: string;
}

export const staffApi = (schoolId: string) => {
  const s = school(schoolId);
  return {
    list: (
      q: {
        staffType?: StaffType;
        status?: string;
        q?: string;
        cursor?: string;
        limit?: number;
      } = {},
    ) => s.get<Page<StaffMember>>('staff', { limit: 200, ...q }),
    get: (id: string) => s.get<StaffMember>(`staff/${id}`),
    mine: () => s.get<{ staff: StaffMember | null }>('staff/me'),
    /** Names only, readable by every staff member. */
    directory: () => s.get<Page<DirectoryStaff>>('staff-directory'),
    create: (b: StaffInput) => s.post<{ staff: StaffMember; credentials: Credentials }>('staff', b),
    update: (
      id: string,
      b: Partial<Omit<StaffInput, 'staffType'>> & { status?: 'active' | 'inactive' },
    ) => s.patch<StaffMember>(`staff/${id}`, b),
    resetPassword: (id: string, reason?: string) =>
      s.post<{ credentials: Credentials }>(`staff/${id}/reset-password`, reason ? { reason } : {}),
    designations: () => s.get<Page<Designation>>('staff-designations'),
    createDesignation: (name: string) => s.post<Designation>('staff-designations', { name }),
    updateDesignation: (id: string, b: { name?: string; status?: 'active' | 'inactive' }) =>
      s.patch<Designation>(`staff-designations/${id}`, b),
  };
};

export interface StudentInput {
  fullName: string;
  admissionNumber: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  guardianName?: string;
  guardianPhone?: string;
  address?: string;
  sectionId?: string;
  rollNumber?: number;
}

export const studentsApi = (schoolId: string) => {
  const s = school(schoolId);
  return {
    list: (
      q: { sectionId?: string; status?: string; q?: string; cursor?: string; limit?: number } = {},
    ) => s.get<Page<Student>>('students', { limit: 200, ...q }),
    get: (id: string) => s.get<Student>(`students/${id}`),
    create: (b: StudentInput) =>
      s.post<{ student: Student; credentials: Credentials }>('students', b),
    update: (
      id: string,
      b: Partial<Omit<StudentInput, 'admissionNumber' | 'sectionId' | 'rollNumber'>> & {
        status?: Student['status'];
      },
    ) => s.patch<Student>(`students/${id}`, b),
    enroll: (id: string, b: { sectionId: string; rollNumber?: number }) =>
      s.post<Student>(`students/${id}/enrollment`, b),
    resetPassword: (id: string, reason?: string) =>
      s.post<{ credentials: Credentials }>(
        `students/${id}/reset-password`,
        reason ? { reason } : {},
      ),
  };
};

/** Reads every page of a cursor-paginated list (lists here are a few hundred rows at most). */
export async function allPages<T>(load: (cursor?: string) => Promise<Page<T>>): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < 50; i++) {
    const page = await load(cursor);
    out.push(...page.items);
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return out;
}
