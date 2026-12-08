/// <reference types="jest" />
import type * as StudentApiModule from '@/api/studentApi';
import type * as AccountMock from '@/mock/account';
import type * as SyllabusMock from '@/mock/syllabus';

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
    apiClient: {},
    queryClient: { clear: jest.fn() },
    SecureStorage: {
      getItem: async (k: string) => store.get(k) ?? null,
      setItem: async (k: string, v: string) => void store.set(k, v),
      removeItem: async (k: string) => void store.delete(k),
    },
  };
});

// The API: sample answers (src/mock/account.ts, src/mock/syllabus.ts); a test overrides one with
// jest.mocked(studentApi.x).mockRejectedValueOnce(...). Helpers (toSession, errorCode) stay real.
jest.mock('@/api/studentApi', () => {
  const actual = jest.requireActual<typeof StudentApiModule>('@/api/studentApi');
  const account = jest.requireActual<typeof AccountMock>('@/mock/account');
  const syllabus = jest.requireActual<typeof SyllabusMock>('@/mock/syllabus');
  return {
    ...actual,
    studentApi: {
      signIn: jest.fn(),
      changePassword: jest.fn(async () => undefined),
      me: jest.fn(),
      savePreferredLanguage: jest.fn(async () => undefined),
      studentProfile: jest.fn(async () => account.mockStudentCard),
      mySyllabi: jest.fn(async () => syllabus.mockMySyllabi),
      signOut: jest.fn(async () => undefined),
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
