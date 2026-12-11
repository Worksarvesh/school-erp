import { useQuery } from '@tanstack/react-query';
import { studentApi } from './studentApi';
import type { StudentCard } from './types';

export const ACCOUNT_KEYS = {
  student: ['me', 'student'] as const,
  syllabi: (schoolId: string) => ['my-syllabi', schoolId] as const,
};

export interface Account {
  /** The signed-in student's own record (GET /v1/me/student). */
  student: StudentCard | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

/**
 * The signed-in student (GET /v1/me/student). V1 has only the Student role. Used only by screens
 * behind the root layout's sign-in guard.
 */
export function useAccount(): Account {
  const q = useQuery({ queryKey: ACCOUNT_KEYS.student, queryFn: studentApi.studentProfile });
  return {
    student: q.data,
    // isLoading, not isPending: a query that cannot run (offline, paused) is not shown as loading forever.
    isLoading: q.isLoading,
    isError: q.isError,
    refetch: () => void q.refetch(),
  };
}

/** The student's published syllabi (GET /v1/schools/:schoolId/my-syllabi). */
export function useMySyllabi() {
  const { student, isLoading, isError, refetch } = useAccount();
  const syllabi = useQuery({
    queryKey: ACCOUNT_KEYS.syllabi(student?.school.id ?? ''),
    queryFn: () => studentApi.mySyllabi(student!.school.id),
    enabled: student !== undefined,
  });
  return {
    data: syllabi.data,
    isLoading: isLoading || (student !== undefined && syllabi.isPending),
    isError: isError || syllabi.isError,
    refetch: () => {
      refetch();
      void syllabi.refetch();
    },
  };
}

/** "Class 8 A" style parts of a card; empty strings before the first enrollment. */
export function classParts(card: StudentCard | undefined) {
  return {
    className: card?.enrollment?.className?.replace(/^Class\s+/i, '') ?? '',
    section: card?.enrollment?.sectionName ?? '',
    rollNumber: card?.enrollment?.rollNumber ?? null,
    academicYear: card?.enrollment?.academicYearName ?? '',
  };
}

/** An Indian number as stored (+91XXXXXXXXXX) -> the 10 digits the profile forms use. */
export const localMobile = (phone: string | null | undefined) => phone?.replace(/^\+91/, '') ?? '';

/** First word of a name, for the greeting. */
export const firstName = (fullName: string | undefined) => fullName?.trim().split(/\s+/)[0] ?? '';

/** The school logo as a data: URI, or null (no logo, sample-data mode, or not loaded yet). */
export function useSchoolLogo(logoUrl: string | null | undefined): string | null {
  const q = useQuery({
    queryKey: ['school-logo', logoUrl],
    queryFn: () => studentApi.schoolLogo(logoUrl!),
    enabled: Boolean(logoUrl),
    staleTime: Infinity,
  });
  return q.data ?? null;
}
