import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../api/client.js';
import { queryClient } from '../api/query-client.js';
import { useAuthStore } from './auth.store.js';

// The real auth store and API client; only the device's secure storage is a Map (Expo's native
// modules do not load under Node).
const { store } = vi.hoisted(() => {
  Object.assign(globalThis, { __DEV__: true });
  return { store: new Map<string, string>() };
});
vi.mock('../storage/secure-store.js', () => ({
  SecureStorage: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => void store.set(k, v),
    removeItem: async (k: string) => void store.delete(k),
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
  store.clear();
  queryClient.clear();
});

const cached = () => queryClient.getQueryCache().getAll().length;

describe('when a session ends, nothing of it stays on the device', () => {
  it('sign-out empties the API cache and the tokens', async () => {
    store.set('school_erp_access_token', 'a');
    store.set('school_erp_refresh_token', 'r');
    queryClient.setQueryData(['me', 'student'], { fullName: 'First student' });
    await useAuthStore.getState().logout();
    expect(cached()).toBe(0);
    expect(store.size).toBe(0);
  });

  it('a failed refresh (session revoked) empties the API cache too', async () => {
    store.set('school_erp_access_token', 'old');
    store.set('school_erp_refresh_token', 'revoked');
    queryClient.setQueryData(['my-syllabi', 'school-1'], { items: ['chapter'] });
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('401'));
    const client = createApiClient('http://api.test');
    client.defaults.adapter = async (config) => {
      throw Object.assign(new Error('401'), {
        config,
        response: { status: 401, data: { error: { code: 'unauthorized', message: 'x' } } },
      });
    };
    await expect(client.get('/v1/me/student')).rejects.toMatchObject({ code: 'session_expired' });
    expect(cached()).toBe(0);
    expect(store.size).toBe(0);
  });
});
