import { create } from 'zustand';
import { SecureStorage, queryClient, useAuthStore } from '@school-erp/mobile-core';
import type { ApiRole, Me } from '@/core/api/types';
import { authApi } from '@/core/api/services';
import { isApiError } from '@/core/api/http';
import { effectivePermissions } from '@/core/permissions/effective';

/**
 * Staff app session: who is signed in, their staff memberships (one per school and role) and
 * which one is active. Tokens live in @school-erp/mobile-core's useAuthStore.
 *
 * Everything is reloaded from GET /v1/me on start; only the active school and role are kept on
 * the device. Switching membership switches school and permissions together.
 */
export type StaffRole =
  'principal' | 'school_admin' | 'vice_principal' | 'teacher' | 'non_teaching_staff';

export const STAFF_ROLES: StaffRole[] = [
  'principal',
  'school_admin',
  'vice_principal',
  'teacher',
  'non_teaching_staff',
];

export const ROLE_LABELS: Record<StaffRole, string> = {
  principal: 'Principal',
  school_admin: 'Admin',
  vice_principal: 'Vice Principal',
  teacher: 'Teaching staff',
  non_teaching_staff: 'Non-teaching staff',
};

export interface Membership {
  schoolId: string;
  schoolName: string;
  /** Display form, e.g. SCH0001 */
  schoolCode: string;
  role: StaffRole;
  roleLabel: string;
  /** Live keys from the API plus interim keys for modules whose API is not built yet. */
  permissions: string[];
}

export type LoginPath = 'principal' | 'staff';

const ACTIVE_KEY = 'school_app_active_membership';

interface SessionState {
  me: Me | null;
  memberships: Membership[];
  active: Membership | null;
  mustChangePassword: boolean;
  loginPath: LoginPath | null;
  /** Principal OTP: the mobile number the code was sent to. Never logged. */
  pendingMobile: string | null;
  isHydrated: boolean;

  hydrate: () => Promise<void>;
  /** Reloads /v1/me (after sign-in, a password change or a verification decision). */
  refresh: () => Promise<Me | null>;
  setLoginPath: (p: LoginPath | null) => void;
  setPendingMobile: (m: string | null) => void;
  switchTo: (schoolId: string, role: StaffRole) => Promise<void>;
  clear: () => Promise<void>;
}

function toMemberships(me: Me): Membership[] {
  return me.schools.flatMap((s) =>
    s.roles
      .filter((r): r is StaffRole => (STAFF_ROLES as ApiRole[]).includes(r))
      .map((role) => ({
        schoolId: s.schoolId,
        schoolName: s.name,
        schoolCode: s.code.toUpperCase(),
        role,
        roleLabel: ROLE_LABELS[role],
        permissions: effectivePermissions(role, s.permissions),
      })),
  );
}

export const useSession = create<SessionState>((set, get) => ({
  me: null,
  memberships: [],
  active: null,
  mustChangePassword: false,
  loginPath: null,
  pendingMobile: null,
  isHydrated: false,

  hydrate: async () => {
    if (useAuthStore.getState().isAuthenticated) {
      try {
        await get().refresh();
      } catch {
        // Offline or the API is down: keep the user signed in; screens show their own errors.
      }
    }
    set({ isHydrated: true });
  },

  refresh: async () => {
    try {
      const me = await authApi.me();
      const memberships = toMemberships(me);
      const stored = await SecureStorage.getItem(ACTIVE_KEY);
      const current = get().active;
      const pick =
        memberships.find(
          (m) => current && m.schoolId === current.schoolId && m.role === current.role,
        ) ??
        memberships.find((m) => `${m.schoolId}:${m.role}` === stored) ??
        memberships[0] ??
        null;
      set({ me, memberships, active: pick, mustChangePassword: me.mustChangePassword });
      if (pick) await SecureStorage.setItem(ACTIVE_KEY, `${pick.schoolId}:${pick.role}`);
      return me;
    } catch (e) {
      if (isApiError(e, 401)) {
        await get().clear();
        await useAuthStore.getState().logout();
        return null;
      }
      throw e;
    }
  },

  setLoginPath: (loginPath) => set({ loginPath }),
  setPendingMobile: (pendingMobile) => set({ pendingMobile }),

  switchTo: async (schoolId, role) => {
    const next = get().memberships.find((m) => m.schoolId === schoolId && m.role === role);
    if (!next) return;
    set({ active: next });
    await SecureStorage.setItem(ACTIVE_KEY, `${schoolId}:${role}`);
  },

  clear: async () => {
    set({
      me: null,
      memberships: [],
      active: null,
      mustChangePassword: false,
      loginPath: null,
      pendingMobile: null,
    });
    queryClient.clear();
    await SecureStorage.removeItem(ACTIVE_KEY);
  },
}));

/** The active membership; screens inside the signed-in area can rely on it. */
export function useActive(): Membership {
  const active = useSession((s) => s.active);
  if (!active) throw new Error('No active school membership');
  return active;
}

/** Sign out on this device: ends the API session, then forgets everything local. */
export async function signOut(): Promise<void> {
  try {
    await authApi.logout();
  } catch {
    // Already signed out on the server, or offline: sign out locally anyway.
  }
  await useSession.getState().clear();
  await useAuthStore.getState().logout();
}
