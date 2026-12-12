import { ApiError, type LoginResponseDto } from '@school-erp/api-client';
import { apiClient, useAuthStore } from '@school-erp/mobile-core';
import type { AxiosRequestConfig } from 'axios';
import type { Language } from '@school-erp/i18n';
import { isLive } from '@/core/api/live';
import { mockStudentCard } from '@/mock/account';
import { mockMySyllabi } from '@/mock/syllabus';
import type {
  CalendarEntry,
  MeResponse,
  MyNotifications,
  MySyllabi,
  SignInResult,
  StudentCard,
} from './types';

/** Every Student App call to the API. Tokens live in secure storage (mobile-core); 401s refresh. */
const DEVICE = 'Student App';

/** The auth store keeps tokens in secure storage and drives the root layout guard. */
export function toSession(r: SignInResult): LoginResponseDto {
  return {
    tokens: {
      accessToken: r.accessToken,
      refreshToken: r.refreshToken,
      sessionId: r.refreshToken.split('.')[0] ?? '',
      expiresIn: r.accessTokenExpiresIn,
    },
    user: { id: r.user.id, fullName: r.user.fullName, roles: ['student'] },
  };
}

export const studentApi = {
  /** Profile → Delete account: files (or returns the open) deletion request for this account. */
  requestDeletion: async () =>
    (await apiClient.post<{ id: string; status: string }>('/v1/me/deletion-request', {})).data,

  signIn: async (username: string, password: string) =>
    (
      await apiClient.post<SignInResult>('/v1/auth/login', {
        identifier: username,
        password,
        deviceName: DEVICE,
      })
    ).data,

  changePassword: async (
    currentPassword: string,
    newPassword: string,
    config?: AxiosRequestConfig,
  ) => {
    await apiClient.post('/v1/me/password', { currentPassword, newPassword }, config);
  },

  /** "Skip for now": keeps the temporary password until it expires (the API records the choice). */
  skipPasswordChange: async (config?: AxiosRequestConfig) => {
    await apiClient.post('/v1/me/password/skip', undefined, config);
  },

  me: async (config?: AxiosRequestConfig) =>
    (await apiClient.get<MeResponse>('/v1/me', config)).data,

  savePreferredLanguage: async (preferredLanguage: Language, config?: AxiosRequestConfig) => {
    await apiClient.patch('/v1/me/preferences', { preferredLanguage }, config);
  },

  // Sample-data mode (no EXPO_PUBLIC_API_URL, sign-in skipped): Home, Profile and Syllabus show the sample student.
  studentProfile: async () =>
    isLive
      ? (await apiClient.get<{ student: StudentCard }>('/v1/me/student')).data.student
      : mockStudentCard,

  mySyllabi: async (schoolId: string) =>
    isLive
      ? (await apiClient.get<MySyllabi>(`/v1/schools/${schoolId}/my-syllabi`)).data
      : mockMySyllabi,

  /** The school calendar between two dates (YYYY-MM-DD, at most 400 days); live mode only. */
  calendar: async (schoolId: string, from: string, to: string) =>
    (
      await apiClient.get<{ items: CalendarEntry[] }>(`/v1/schools/${schoolId}/calendar-events`, {
        params: { from, to },
      })
    ).data.items,

  /** In-app notifications (for example a new assignment); live mode only. */
  notifications: async (schoolId: string) =>
    (await apiClient.get<MyNotifications>(`/v1/schools/${schoolId}/notifications`)).data,
  markNotificationRead: async (schoolId: string, id: string) => {
    await apiClient.post(`/v1/schools/${schoolId}/notifications/${id}/read`, {});
  },
  markAllNotificationsRead: async (schoolId: string) => {
    await apiClient.post(`/v1/schools/${schoolId}/notifications/read-all`, {});
  },

  /**
   * The school logo (GET logoUrl, an authenticated API path) as a data: URI for <Image>, or null
   * when the school has none.
   */
  schoolLogo: async (logoUrl: string) => {
    const r = await apiClient.get<ArrayBuffer>(logoUrl, { responseType: 'arraybuffer' });
    const type = String(r.headers['content-type'] ?? '');
    if (r.status !== 200 || !/^image\/(png|jpeg|webp)$/.test(type)) return null;
    const bytes = new Uint8Array(r.data);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return `data:${type};base64,${btoa(bin)}`;
  },

  /** Ends the session of this token on the server (a sign-in that must not be kept). */
  endSession: async (config: AxiosRequestConfig) => {
    await apiClient.post('/v1/auth/logout', undefined, config);
  },

  /** Ends this device's session on the server (best effort), then on the device. */
  signOut: async () => {
    await apiClient.post('/v1/auth/logout').catch(() => undefined);
    await useAuthStore.getState().logout();
  },
};

/** The API's error code, or 'network' when the API could not be reached. */
export function errorCode(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status >= 500 || error.code === 'NETWORK_ERROR' ? 'network' : error.code;
  }
  return 'network';
}
