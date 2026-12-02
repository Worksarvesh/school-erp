import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/state/session';
import { isApiError } from './http';
import { academicsApi, allPages, staffApi, studentsApi } from './services';
import type { Section, Student } from './types';

/**
 * React Query hooks for the API. Every key starts with the school id, so switching school never
 * shows another school's data. Lists are small (a school's setup, staff and students) and loaded
 * whole; screens filter in memory.
 */
const useSchoolId = () => useSession((s) => s.active?.schoolId ?? '');
const useHas = (key: string) => useSession((s) => s.active?.permissions.includes(key) ?? false);

export const keys = {
  years: (s: string) => [s, 'academic-years'] as const,
  timings: (s: string, y: string) => [s, 'timings', y] as const,
  classes: (s: string) => [s, 'classes'] as const,
  classSubjects: (s: string, c: string) => [s, 'class-subjects', c] as const,
  sections: (s: string) => [s, 'sections'] as const,
  subjects: (s: string) => [s, 'subjects'] as const,
  designations: (s: string) => [s, 'designations'] as const,
  staff: (s: string) => [s, 'staff'] as const,
  directory: (s: string) => [s, 'staff-directory'] as const,
  myStaff: (s: string) => [s, 'staff-me'] as const,
  students: (s: string) => [s, 'students'] as const,
  student: (s: string, id: string) => [s, 'student', id] as const,
};

export function useYears() {
  const s = useSchoolId();
  const allowed = useHas('academics.read');
  return useQuery({
    queryKey: keys.years(s),
    queryFn: async () => (await academicsApi(s).years()).items,
    enabled: !!s && allowed,
  });
}

/** The active academic year, else the newest one. */
export function useCurrentYear() {
  const q = useYears();
  const year = useMemo(
    () => q.data?.find((y) => y.status === 'active') ?? q.data?.[0] ?? null,
    [q.data],
  );
  return { ...q, year };
}

export function useTimings(yearId: string | null | undefined) {
  const s = useSchoolId();
  return useQuery({
    queryKey: keys.timings(s, yearId ?? ''),
    queryFn: async () => {
      try {
        return await academicsApi(s).timings(yearId!);
      } catch (e) {
        if (isApiError(e, 404)) return null;
        throw e;
      }
    },
    enabled: !!s && !!yearId,
  });
}

export function useClasses() {
  const s = useSchoolId();
  const allowed = useHas('academics.read');
  return useQuery({
    queryKey: keys.classes(s),
    queryFn: async () => (await academicsApi(s).classes()).items,
    enabled: !!s && allowed,
  });
}

export function useClassSubjects(classId: string | null | undefined) {
  const s = useSchoolId();
  return useQuery({
    queryKey: keys.classSubjects(s, classId ?? ''),
    queryFn: async () => (await academicsApi(s).classSubjects(classId!)).items,
    enabled: !!s && !!classId,
  });
}

/** Sections of the current academic year. */
export function useSections() {
  const s = useSchoolId();
  const { year } = useCurrentYear();
  const q = useQuery({
    queryKey: [...keys.sections(s), year?.id ?? ''],
    queryFn: async () => (await academicsApi(s).sections({ academicYearId: year!.id })).items,
    enabled: !!s && !!year,
  });
  return q;
}

export function useSubjects() {
  const s = useSchoolId();
  const allowed = useHas('academics.read');
  return useQuery({
    queryKey: keys.subjects(s),
    queryFn: async () => (await academicsApi(s).subjects()).items,
    enabled: !!s && allowed,
  });
}

export function useDesignations() {
  const s = useSchoolId();
  const allowed = useHas('staff.read');
  return useQuery({
    queryKey: keys.designations(s),
    queryFn: async () => (await staffApi(s).designations()).items,
    enabled: !!s && allowed,
  });
}

/** Full staff records (needs staff.read). */
export function useStaff() {
  const s = useSchoolId();
  const allowed = useHas('staff.read');
  return useQuery({
    queryKey: keys.staff(s),
    queryFn: () => allPages((cursor) => staffApi(s).list({ cursor })),
    enabled: !!s && allowed,
  });
}

/** Names of active staff for everyone (no contact details). */
export function useDirectory() {
  const s = useSchoolId();
  const allowed = useHas('academics.read');
  return useQuery({
    queryKey: keys.directory(s),
    queryFn: async () => (await staffApi(s).directory()).items,
    enabled: !!s && allowed,
  });
}

export function useMyStaff() {
  const s = useSchoolId();
  return useQuery({
    queryKey: keys.myStaff(s),
    queryFn: async () => (await staffApi(s).mine()).staff,
    enabled: !!s,
  });
}

export function useStudents() {
  const s = useSchoolId();
  const allowed = useHas('students.read');
  return useQuery({
    queryKey: keys.students(s),
    queryFn: () => allPages((cursor) => studentsApi(s).list({ cursor })),
    enabled: !!s && allowed,
  });
}

export function useStudent(id: string) {
  const s = useSchoolId();
  return useQuery({
    queryKey: keys.student(s, id),
    queryFn: () => studentsApi(s).get(id),
    enabled: !!s && !!id,
  });
}

/** Mutation that refreshes the given lists of the active school when it succeeds. */
export function useSchoolMutation<I, O>(
  fn: (schoolId: string, input: I) => Promise<O>,
  invalidate: (keyof typeof keys)[],
) {
  const s = useSchoolId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: I) => fn(s, input),
    onSuccess: async () => {
      await Promise.all(invalidate.map((k) => qc.invalidateQueries({ queryKey: [s, keyPart(k)] })));
    },
  });
}

const keyPart = (k: keyof typeof keys) =>
  ({
    years: 'academic-years',
    timings: 'timings',
    classes: 'classes',
    classSubjects: 'class-subjects',
    sections: 'sections',
    subjects: 'subjects',
    designations: 'designations',
    staff: 'staff',
    directory: 'staff-directory',
    myStaff: 'staff-me',
    students: 'students',
    student: 'student',
  })[k];

// Labels ------------------------------------------------------------------------------------------

/** '8-B' from a section (class names are like 'Class 8'). */
export const sectionLabel = (s: Pick<Section, 'className' | 'name'> | null | undefined) =>
  s ? `${s.className.replace(/^Class\s*/i, '')}-${s.name}` : '—';

export const studentSection = (st: Student) =>
  st.enrollment
    ? `${(st.enrollment.className ?? '').replace(/^Class\s*/i, '')}-${st.enrollment.sectionName ?? ''}`
    : 'Not in a section';

export const STAFF_TYPE_LABEL = {
  admin: 'Admin',
  vice_principal: 'Vice Principal',
  teaching: 'Teaching staff',
  non_teaching: 'Non-teaching staff',
} as const;
