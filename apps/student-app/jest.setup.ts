/// <reference types="jest" />
// Device and navigation stand-ins for jest: secure storage lives in memory (shared across
// jest.isolateModules, like the phone's storage across an app restart), sign-in state is a stub.
jest.mock('@school-erp/mobile-core', () => {
  const g = globalThis as unknown as { __secureStore?: Map<string, string> };
  const store = (g.__secureStore ??= new Map<string, string>());
  const auth = {
    isAuthenticated: false,
    setSession: jest.fn(async () => undefined),
    logout: jest.fn(async () => undefined),
  };
  const useAuthStore = Object.assign((select: (s: typeof auth) => unknown) => select(auth), {
    getState: () => auth,
    setState: (p: Partial<typeof auth>) => Object.assign(auth, p),
  });
  return {
    useAuthStore,
    SecureStorage: {
      getItem: async (k: string) => store.get(k) ?? null,
      setItem: async (k: string, v: string) => void store.set(k, v),
      removeItem: async (k: string) => void store.delete(k),
    },
  };
});

jest.mock('expo-router', () => {
  const router = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
  return {
    useRouter: () => router,
    useLocalSearchParams: () => ({}),
    useSegments: () => [],
    Redirect: () => null,
    Link: ({ children }: { children: unknown }) => children,
  };
});

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
