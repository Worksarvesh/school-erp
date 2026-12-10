import { apiClient } from '@school-erp/mobile-core';

/**
 * The school's server, when the app is started with EXPO_PUBLIC_API_URL. Without it the app runs on
 * sample data and opens straight on Home. Sign-in itself is in src/api/studentApi.ts.
 * Written with dot notation so Expo puts the value into the bundle.
 */
export const isLive = Boolean(process.env.EXPO_PUBLIC_API_URL);

interface Me {
  schools: { schoolId: string; roles: string[] }[];
}

export interface HomeworkItem {
  id: string;
  title: string;
  details: string | null;
  subjectName: string;
  assignedOn: string;
  dueDate: string;
  maxMarks: number | null;
  done: boolean;
  doneOn: string | null;
  marks: number | null;
  /** The student's own "done" from this app (`done` is the teacher's tick). */
  markedDoneOn: string | null;
}

/** `/v1/schools/<id>` of the signed-in student's school. */
export async function studentSchoolPath(): Promise<string> {
  const me = await apiClient.get<Me>('/v1/me');
  const school = me.data.schools.find((s) => s.roles.includes('student'));
  if (!school) throw new Error('not_a_student');
  return `/v1/schools/${school.schoolId}`;
}

/** The signed-in student's assignments, from their class's homework. */
export async function myHomework(): Promise<HomeworkItem[]> {
  const { data } = await apiClient.get<{ items: HomeworkItem[] }>(
    `${await studentSchoolPath()}/homework/mine`,
  );
  return data.items;
}
