/// <reference types="jest" />
import type * as StudentApiModule from '@/api/studentApi';
import type * as AccountMock from '@/mock/account';
import type * as SyllabusMock from '@/mock/syllabus';
import type * as Zustand from 'zustand';

// Device and navigation stand-ins for jest: secure storage lives in memory (shared across
// jest.isolateModules, like the phone's storage across an app restart), sign-in state is a small
// real store.
jest.mock('@school-erp/mobile-core', () => {
  const g = globalThis as unknown as { __secureStore?: Map<string, string> };
  const store = (g.__secureStore ??= new Map<string, string>());
  // A real zustand store (session.ts subscribes to it); logout ends the session like the real one.
  const { create } = jest.requireActual<typeof Zustand>('zustand');
  const useAuthStore = create<{
    isAuthenticated: boolean;
    setSession: () => Promise<void>;
    logout: () => Promise<void>;
  }>()((set) => ({
    isAuthenticated: false,
    setSession: jest.fn(async () => undefined),
    logout: jest.fn(async () => set({ isAuthenticated: false })),
  }));
  return {
    useAuthStore,
    useServerWaking: create<{ count: number }>()(() => ({ count: 0 })),
    apiClient: {},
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
      requestDeletion: jest.fn(async () => ({ id: 'r1', status: 'pending' })),
      calendar: jest.fn(async () => []),
      notifications: jest.fn(async () => ({ unread: 0, items: [] })),
      markNotificationRead: jest.fn(async () => undefined),
      markAllNotificationsRead: jest.fn(async () => undefined),
      changePassword: jest.fn(async () => undefined),
      skipPasswordChange: jest.fn(async () => undefined),
      me: jest.fn(),
      savePreferredLanguage: jest.fn(async () => undefined),
      studentProfile: jest.fn(async () => account.mockStudentCard),
      mySyllabi: jest.fn(async () => syllabus.mockMySyllabi),
      schoolLogo: jest.fn(async () => null),
      endSession: jest.fn(async () => undefined),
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
