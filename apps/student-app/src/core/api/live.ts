import { createApiClient } from '@school-erp/mobile-core';
import type { LoginResponseDto } from '@school-erp/api-client';

/**
 * The school's server, when the app is started with EXPO_PUBLIC_API_URL. Without it the app runs on
 * sample data only. Only sign-in and assignments use the server so far.
 * Written with dot notation so Expo puts the value into the bundle.
 */
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const isLive = Boolean(API_URL);

const client = isLive ? createApiClient(API_URL) : null;

interface Me {
  id: string;
  fullName: string;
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

/** Signs a student in with the username the school gave. Null: the account is not a student's. */
export async function signInStudent(
  username: string,
  password: string,
): Promise<LoginResponseDto | null> {
  const { data } = await client!.post<{
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresIn: number;
  }>('/v1/auth/login', { identifier: username, password });
  const me = await client!.get<Me>('/v1/me', {
    headers: { Authorization: `Bearer ${data.accessToken}` },
  });
  const school = me.data.schools.find((s) => s.roles.includes('student'));
  if (!school) return null;
  return {
    tokens: {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      sessionId: 'api',
      expiresIn: data.accessTokenExpiresIn,
    },
    user: {
      id: me.data.id,
      fullName: me.data.fullName,
      phone: null,
      roles: ['student'],
      activeSchoolId: school.schoolId,
    },
  };
}

export async function myHomework(): Promise<HomeworkItem[]> {
  const me = await client!.get<Me>('/v1/me');
  const school = me.data.schools.find((s) => s.roles.includes('student'));
  if (!school) return [];
  const { data } = await client!.get<{ items: HomeworkItem[] }>(
    `/v1/schools/${school.schoolId}/homework/mine`,
  );
  return data.items;
}
