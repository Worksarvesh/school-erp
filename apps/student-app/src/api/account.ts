import { i18n } from '@/i18n';
import { useQuery } from '@tanstack/react-query';
import { isLive } from '@/core/api/live';
import { studentApi } from './studentApi';
import type { StudentCard } from './types';

export const ACCOUNT_KEYS = {
  student: ['me', 'student'] as const,
  syllabi: (schoolId: string) => ['my-syllabi', schoolId] as const,
  events: (schoolId: string) => ['school-events', schoolId] as const,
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

/**
 * While the student still uses a temporary password ("Skip for now"): when it expires (ISO), else
 * null. Live mode only (GET /v1/me).
 */
export function useTemporaryPasswordUntil(): string | null {
  const q = useQuery({
    queryKey: ['me', 'temporary-password'],
    queryFn: async () => {
      const me = await studentApi.me();
      return me?.mustChangePassword ? (me.temporaryPasswordExpiresAt ?? null) : null;
    },
    enabled: isLive,
  });
  return q.data ?? null;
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

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * The school's events for students (not holidays, not staff-only) from about six months back to
 * six months ahead (GET /v1/schools/:schoolId/calendar-events; students hold calendar.read).
 */
export function useSchoolEvents() {
  const { student, isLoading, isError, refetch } = useAccount();
  const events = useQuery({
    queryKey: ACCOUNT_KEYS.events(student?.school.id ?? ''),
    queryFn: async () => {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 180);
      const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 200);
      const items = await studentApi.calendar(student!.school.id, ymd(from), ymd(to));
      return items.filter((e) => e.kind === 'event' && e.audience !== 'staff');
    },
    enabled: student !== undefined,
  });
  return {
    data: events.data,
    isLoading: isLoading || (student !== undefined && events.isPending),
    isError: isError || events.isError,
    refetch: () => {
      refetch();
      void events.refetch();
    },
  };
}

const PRE_PRIMARY: Record<string, 'nursery' | 'lkg' | 'ukg'> = {
  nursery: 'nursery',
  lkg: 'lkg',
  kg1: 'lkg',
  ukg: 'ukg',
  kg2: 'ukg',
};

/** "Class 8 A" style parts of a card; empty strings before the first enrollment. */
export function classParts(card: StudentCard | undefined) {
  const raw = card?.enrollment?.className?.replace(/^Class\s+/i, '') ?? '';
  const pre = PRE_PRIMARY[raw.replace(/\s+/g, '').toLowerCase()] ?? null;
  return {
    // Pre-primary classes show their translated name and no "Class" word (see `pre`).
    className: pre ? i18n.t(`preprimary.${pre}`) : raw,
    pre,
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
