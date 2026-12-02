import { useEffect, useMemo } from 'react';
import { useActive, useSession } from '@/state/session';
import { workspaceOf, type Workspace } from '@/core/navigation/workspace';
import {
  sectionLabel,
  useCurrentYear,
  useDirectory,
  useMyStaff,
  useSections,
  useStudents,
  useSubjects,
  useTimings,
} from '@/core/api/queries';
import { useDb, useDbStore, visibleNotifications } from '@/core/local/db';
import { apiSeed } from '@/core/local/seed';
import type { Person } from '@/core/local/types';

/** The signed-in member in the active school. */
export function useMe() {
  const active = useActive();
  const me = useSession((s) => s.me);
  const myStaff = useMyStaff();
  const workspace: Workspace = workspaceOf(active.permissions);
  const name = myStaff.data?.fullName ?? me?.fullName ?? active.roleLabel;
  const person: Person = { name: name || active.roleLabel, role: active.roleLabel, userId: me?.id };
  return {
    active,
    me,
    userId: me?.id ?? '',
    name: person.name,
    firstName:
      (person.name.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, '').split(' ')[0] ?? '') || person.name,
    workspace,
    staff: myStaff.data ?? null,
    staffId: myStaff.data?.id ?? '',
    person,
  };
}

/** id -> label maps for the active school, built once per data change. */
export function useLookups() {
  const sections = useSections();
  const subjects = useSubjects();
  const directory = useDirectory();
  return useMemo(() => {
    const sectionMap = new Map((sections.data ?? []).map((s) => [s.id, s]));
    const subjectMap = new Map((subjects.data ?? []).map((s) => [s.id, s]));
    const staffMap = new Map((directory.data ?? []).map((s) => [s.id, s]));
    return {
      sections: sections.data ?? [],
      subjects: subjects.data ?? [],
      staff: directory.data ?? [],
      section: (id: string) => sectionMap.get(id),
      sectionName: (id: string) => sectionLabel(sectionMap.get(id)),
      subjectName: (id: string) => subjectMap.get(id)?.name ?? 'Subject',
      staffName: (id: string | undefined) =>
        id ? (staffMap.get(id)?.fullName ?? 'Staff member') : 'Not assigned',
      loading: sections.isLoading || subjects.isLoading || directory.isLoading,
    };
  }, [
    sections.data,
    subjects.data,
    directory.data,
    sections.isLoading,
    subjects.isLoading,
    directory.isLoading,
  ]);
}

/**
 * Loads the active school's on-device data and, once its sections, subjects, staff and students
 * are known, ties the demo modules to them (once per school). Mounted by the signed-in layout.
 */
export function useBootSchool() {
  const active = useSession((s) => s.active);
  const load = useDbStore((s) => s.load);
  const db = useDbStore((s) => s.db);
  const { year } = useCurrentYear();
  const timings = useTimings(year?.id);
  const sections = useSections();
  const subjects = useSubjects();
  const directory = useDirectory();
  const canStudents = active?.permissions.includes('students.read') ?? false;
  const students = useStudents();

  useEffect(() => {
    if (active) void load(active.schoolId, active.schoolName);
  }, [active, load]);

  useEffect(() => {
    if (!db || !sections.data || !subjects.data || !directory.data || timings.isLoading) return;
    if (canStudents && !students.data) return;
    const needApi = !db.seeded.api;
    const needStudents = !db.seeded.students && (students.data?.length ?? 0) > 0;
    if (!needApi && !needStudents) return;
    useDbStore.getState().update((d) =>
      apiSeed(d, {
        sections: sections.data!,
        subjects: subjects.data!,
        staff: directory.data!,
        students: students.data ?? [],
        timings: timings.data ?? null,
      }),
    );
  }, [
    db,
    sections.data,
    subjects.data,
    directory.data,
    students.data,
    timings.data,
    timings.isLoading,
    canStudents,
  ]);

  return { ready: !!db };
}

export function useUnreadCount(): number {
  const active = useSession((s) => s.active);
  const userId = useSession((s) => s.me?.id ?? '');
  const list = useDb((db) => db.notifications);
  return useMemo(() => {
    if (!list || !active) return 0;
    return visibleNotifications({ notifications: list } as never, active.role, userId).filter(
      (n) => !n.readBy.includes(userId),
    ).length;
  }, [list, active, userId]);
}
