import { apiClient } from '@school-erp/mobile-core';
import { ApiError } from '@school-erp/api-client';
import { schoolPath } from './school-path';

/** Thin typed wrappers over the shared axios client (token + single-flight refresh). */
export const http = {
  get: async <T>(url: string, params?: Record<string, unknown>) =>
    (await apiClient.get<T>(url, { params: clean(params) })).data,
  post: async <T>(url: string, body?: unknown) => (await apiClient.post<T>(url, body ?? {})).data,
  put: async <T>(url: string, body: unknown) => (await apiClient.put<T>(url, body)).data,
  patch: async <T>(url: string, body: unknown) => (await apiClient.patch<T>(url, body)).data,
};

/** Tenant route helpers: the school id only ever goes in the path. */
export const school = (schoolId: string) => ({
  get: <T>(path: string, params?: Record<string, unknown>) =>
    http.get<T>(schoolPath(schoolId, path), params),
  post: <T>(path: string, body?: unknown) => http.post<T>(schoolPath(schoolId, path), body),
  put: <T>(path: string, body: unknown) => http.put<T>(schoolPath(schoolId, path), body),
  patch: <T>(path: string, body: unknown) => http.patch<T>(schoolPath(schoolId, path), body),
});

function clean(params?: Record<string, unknown>) {
  if (!params) return undefined;
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );
}

/** A message that is safe to show: the API's own message, or a generic one. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (e instanceof ApiError) {
    if (e.status === 0 || e.code === 'NETWORK_ERROR') {
      return 'Cannot reach the server. Check your connection and that the API is running.';
    }
    if (e.status === 403)
      return e.message && e.message !== 'Forbidden'
        ? e.message
        : 'You do not have permission to do this.';
    // Validation errors list each problem in `details` (strings from the API).
    const first = (e.details as unknown[] | undefined)?.[0];
    if (e.status === 400 && first) {
      const text = typeof first === 'string' ? first : (first as { message?: string }).message;
      if (text) return text.charAt(0).toUpperCase() + text.slice(1);
    }
    return e.message || fallback;
  }
  return fallback;
}

export const isApiError = (e: unknown, status?: number): e is ApiError =>
  e instanceof ApiError && (status === undefined || e.status === status);
