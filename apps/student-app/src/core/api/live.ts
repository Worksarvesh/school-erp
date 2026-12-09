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
}

/** The signed-in student's assignments, from their class's homework. */
export async function myHomework(): Promise<HomeworkItem[]> {
  const me = await apiClient.get<Me>('/v1/me');
  const school = me.data.schools.find((s) => s.roles.includes('student'));
  if (!school) return [];
  const { data } = await apiClient.get<{ items: HomeworkItem[] }>(
    `/v1/schools/${school.schoolId}/homework/mine`,
  );
  return data.items;
}
