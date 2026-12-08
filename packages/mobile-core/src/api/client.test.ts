import axios, { type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiBaseUrl, createApiClient } from './client.js';

// Expo's native modules do not load under Node: storage is a Map, the auth store a stub. The
// module-level apiClient is built on import, as in a development build.
const { store, logout } = vi.hoisted(() => ({
  store: new Map<string, string>(),
  logout: vi.fn(async () => undefined),
}));
vi.mock('../storage/secure-store.js', () => ({
  SecureStorage: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => void store.set(k, v),
  },
}));
vi.mock('../stores/auth.store.js', () => ({ useAuthStore: { getState: () => ({ logout }) } }));
vi.hoisted(() => Object.assign(globalThis, { __DEV__: true }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  logout.mockClear();
  store.clear();
});

describe('apiBaseUrl (L4: no http fallback outside development)', () => {
  it('a release build without EXPO_PUBLIC_API_URL refuses to start', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', '');
    vi.stubGlobal('__DEV__', false);
    expect(() => apiBaseUrl()).toThrow(/https/);
  });

  it('a release build with an http:// address refuses to start', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', 'http://api.example.in');
    vi.stubGlobal('__DEV__', false);
    expect(() => apiBaseUrl()).toThrow(/https/);
  });

  it('a release build uses its https address', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', 'https://api.example.in');
    vi.stubGlobal('__DEV__', false);
    expect(apiBaseUrl()).toBe('https://api.example.in');
  });

  it('development falls back to the local API', () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', '');
    vi.stubGlobal('__DEV__', true);
    expect(apiBaseUrl()).toBe('http://localhost:3000');
  });
});

describe('apiClient on a 401', () => {
  /** A client whose every call answers 401; records the headers each call carried. */
  function failing() {
    const seen: InternalAxiosRequestConfig[] = [];
    const client = createApiClient('http://api.test');
    client.defaults.adapter = async (config) => {
      seen.push(config);
      throw Object.assign(new Error('401'), {
        config,
        response: { status: 401, data: { error: { code: 'unauthorized', message: 'x' } } },
      });
    };
    return { client, seen };
  }

  it('signs out on the device when the refresh fails', async () => {
    store.set('school_erp_access_token', 'old');
    store.set('school_erp_refresh_token', 'revoked');
    const refresh = vi.spyOn(axios, 'post').mockRejectedValue(new Error('401'));
    const { client } = failing();
    await expect(client.get('/v1/me/student')).rejects.toMatchObject({
      status: 401,
      code: 'session_expired',
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(logout).toHaveBeenCalledOnce();
  });

  it('never refreshes for a wrong password or code, and keeps a token the call brought', async () => {
    store.set('school_erp_access_token', 'stored');
    const refresh = vi.spyOn(axios, 'post');
    const { client, seen } = failing();
    await expect(client.post('/v1/auth/parent/otp/verify', {})).rejects.toBeTruthy();
    await expect(
      client.get('/v1/auth/x', { headers: { Authorization: 'Bearer fresh' } }),
    ).rejects.toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
    expect(seen[0]!.headers.Authorization).toBe('Bearer stored');
    expect(seen[1]!.headers.Authorization).toBe('Bearer fresh');
  });
});
