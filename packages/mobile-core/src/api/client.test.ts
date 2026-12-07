import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiBaseUrl } from './client.js';

// Expo's native modules do not load under Node; the URL check does not touch storage. The
// module-level apiClient is built on import, as in a development build.
vi.mock('../storage/secure-store.js', () => ({ SecureStorage: {} }));
vi.hoisted(() => Object.assign(globalThis, { __DEV__: true }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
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
