import axios, { type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiBaseUrl, COLD_START_RETRY, createApiClient, useServerWaking } from './client.js';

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

describe('apiClient on a cold start (server waking up)', () => {
  /** A client whose first `fails` calls fail with `failure`; later calls answer 200. */
  function flaky(failure: { status?: number; code?: string }, fails = 1) {
    const seen: InternalAxiosRequestConfig[] = [];
    const client = createApiClient('http://api.test');
    client.defaults.adapter = async (config) => {
      seen.push(config);
      if (seen.length <= fails) {
        throw Object.assign(new Error('down'), {
          config,
          code: failure.code,
          response: failure.status ? { status: failure.status, data: '<html>' } : undefined,
        });
      }
      return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
    };
    return { client, seen };
  }

  it('retries a 502 or 503 once, with a longer timeout, and shows "waking" meanwhile', async () => {
    vi.useFakeTimers();
    for (const status of [502, 503]) {
      const { client, seen } = flaky({ status });
      const call = client.post('/v1/schools/s/notices', {});
      await vi.advanceTimersByTimeAsync(0);
      expect(useServerWaking.getState().count).toBe(1);
      await vi.advanceTimersByTimeAsync(COLD_START_RETRY.delayMs);
      await expect(call).resolves.toMatchObject({ data: { ok: true } });
      expect(seen).toHaveLength(2);
      expect(seen[1]!.timeout).toBe(COLD_START_RETRY.timeoutMs);
      expect(useServerWaking.getState().count).toBe(0);
    }
    vi.useRealTimers();
  });

  it('retries a timed-out read or sign-in, but never a timed-out write', async () => {
    vi.useFakeTimers();
    const read = flaky({ code: 'ECONNABORTED' });
    const r = read.client.get('/v1/me/student');
    await vi.advanceTimersByTimeAsync(COLD_START_RETRY.delayMs);
    await expect(r).resolves.toBeTruthy();
    const signIn = flaky({ code: 'ECONNABORTED' });
    const s = signIn.client.post('/v1/auth/login', {});
    await vi.advanceTimersByTimeAsync(COLD_START_RETRY.delayMs);
    await expect(s).resolves.toBeTruthy();
    vi.useRealTimers();

    const write = flaky({ code: 'ECONNABORTED' });
    await expect(write.client.post('/v1/schools/s/notices', {})).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    expect(write.seen).toHaveLength(1);
  });

  it('retries only once, then gives the error', async () => {
    vi.useFakeTimers();
    const { client, seen } = flaky({ status: 503 }, 5);
    const call = client.get('/v1/me');
    const done = expect(call).rejects.toMatchObject({ status: 503 });
    await vi.advanceTimersByTimeAsync(COLD_START_RETRY.delayMs);
    await done;
    expect(seen).toHaveLength(2);
    expect(useServerWaking.getState().count).toBe(0);
    vi.useRealTimers();
  });
});
