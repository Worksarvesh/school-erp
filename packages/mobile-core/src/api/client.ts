import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ApiError, type BackendErrorResponse } from '@school-erp/api-client';
import { create } from 'zustand';
import { SecureStorage } from '../storage/secure-store.js';
import { useAuthStore } from '../stores/auth.store.js';

const ACCESS_TOKEN_KEY = 'school_erp_access_token';
const REFRESH_TOKEN_KEY = 'school_erp_refresh_token';

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null): void {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token!);
    }
  });
  failedQueue = [];
}

declare const __DEV__: boolean | undefined;

/**
 * Requests waiting for a server that is starting up (a host's cold start can take about a minute).
 * Above 0, the app shows "Connecting to your school… this can take a minute" instead of an error.
 */
export const useServerWaking = create<{ count: number }>(() => ({ count: 0 }));

/** Wait before the one retry, and the longer timeout it gets (a cold start takes ~50 s). */
export const COLD_START_RETRY = { delayMs: 2000, timeoutMs: 60000 };

/**
 * Worth one retry: the server is starting (502/503 from the host's proxy: the request never reached
 * the API, so any method is safe), or the call timed out. After a timeout the API may have run the
 * request, so only reads and sign-in calls (a second session is harmless) are sent again.
 */
function coldStartRetryable(error: {
  code?: string;
  response?: { status?: number };
  config?: AxiosRequestConfig;
}): boolean {
  const status = error.response?.status;
  if (status === 502 || status === 503) return true;
  const timedOut = !error.response && (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT');
  const method = (error.config?.method ?? 'get').toLowerCase();
  return timedOut && (method === 'get' || !!error.config?.url?.includes('/v1/auth/'));
}

/**
 * The API address. A local http fallback exists only in development (React Native's __DEV__);
 * a release build must be given an https address (security hardening L4).
 */
export function apiBaseUrl(baseURL?: string): string {
  const url = baseURL || process.env['EXPO_PUBLIC_API_URL'] || process.env['NEXT_PUBLIC_API_URL'];
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    return url || 'http://localhost:3000';
  }
  if (!url?.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_API_URL must be an https:// address in a release build');
  }
  return url;
}

export function createApiClient(baseURL?: string): AxiosInstance {
  const url = apiBaseUrl(baseURL);

  const client = axios.create({
    baseURL: url,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor: attach bearer token
  client.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      const token = await SecureStorage.getItem(ACCESS_TOKEN_KEY);
      // A call may carry its own token (sign-in, before the session is stored).
      if (token && config.headers && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  // Response interceptor: single-flight refresh on 401
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as AxiosRequestConfig & {
        _retry?: boolean;
        _coldRetry?: boolean;
      };

      if (originalRequest && !originalRequest._coldRetry && coldStartRetryable(error)) {
        originalRequest._coldRetry = true;
        originalRequest.timeout = Math.max(
          originalRequest.timeout ?? 0,
          COLD_START_RETRY.timeoutMs,
        );
        useServerWaking.setState((s) => ({ count: s.count + 1 }));
        try {
          await new Promise((r) => setTimeout(r, COLD_START_RETRY.delayMs));
          return await client(originalRequest);
        } finally {
          useServerWaking.setState((s) => ({ count: Math.max(0, s.count - 1) }));
        }
      }

      // Check if it's a 401 from a regular authenticated endpoint
      if (
        error.response?.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        // Sign-in routes answer 401 for a wrong password or code: nothing to refresh there.
        !originalRequest.url?.includes('/v1/auth/')
      ) {
        if (isRefreshing) {
          // Another request is already refreshing; queue this request
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((newToken) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              return client(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const refreshToken = await SecureStorage.getItem(REFRESH_TOKEN_KEY);
          if (!refreshToken) {
            throw new Error('No refresh token available');
          }

          // Strict single-flight refresh call
          // The API answers with flat tokens ({ accessToken, refreshToken, ... }); older mocks
          // nest them under `tokens`. Accept both.
          const response = await axios.post<
            | { accessToken: string; refreshToken: string }
            | { tokens: { accessToken: string; refreshToken: string } }
          >(`${url}/v1/auth/refresh`, { refreshToken });

          const pair = 'tokens' in response.data ? response.data.tokens : response.data;
          const { accessToken, refreshToken: newRefreshToken } = pair;

          await SecureStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
          await SecureStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);

          processQueue(null, accessToken);

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }
          return client(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          // The session is over (expired, revoked, or the user disabled): sign out on the device.
          await useAuthStore.getState().logout();
          return Promise.reject(
            new ApiError(401, { code: 'session_expired', message: 'Sign in again' }),
          );
        } finally {
          isRefreshing = false;
        }
      }

      // Format into standard ApiError
      if (error.response?.data) {
        const backendData = error.response.data as BackendErrorResponse;
        if (backendData.error) {
          return Promise.reject(new ApiError(error.response.status, backendData.error));
        }
      }

      return Promise.reject(
        new ApiError(error.response?.status || 500, {
          code: 'NETWORK_ERROR',
          message: error.message || 'Network request failed',
        }),
      );
    },
  );

  return client;
}

export const apiClient = createApiClient();
