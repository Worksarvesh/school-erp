import { create } from 'zustand';
import { SecureStorage, useAuthStore } from '@school-erp/mobile-core';
import type { BloodGroup, Gender } from '@/mock/student';

/**
 * Student-app UI session: whether the student has already seen the profile-completion prompt, and
 * the optional profile fields kept on this device.
 *
 * Sign-in itself (isAuthenticated, tokens) stays in @school-erp/mobile-core's useAuthStore, which
 * the root layout guard reads. "Prompt seen" is kept on the device so the profile prompt is shown
 * only once after a student's first login. V1 has only the Student role.
 */
export interface OptionalProfile {
  /** Required fields the student confirmed or corrected on the profile-completion screen. */
  parentName?: string;
  parentMobile?: string;
  gender?: Gender;
  /** ISO date (yyyy-mm-dd). */
  dateOfBirth?: string;
  /** Parent & Guardian screen: the Parent's name / mobile above plus these. */
  motherName?: string;
  motherMobile?: string;
  guardianName?: string;
  guardianMobile?: string;
  heightCm?: number;
  bloodGroup?: BloodGroup;
  weightKg?: number;
  studentMobile?: string;
  email?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  hobbies?: string;
  /** Only when the school has no parent mobile on record; pending school confirmation. */
  pendingParentMobile?: string;
}

const PROFILE_PROMPT_KEY = 'student_app_profile_prompt_seen';

interface SessionState {
  profilePromptSeen: boolean;
  isHydrated: boolean;
  optionalProfile: OptionalProfile;
  hydrate: () => Promise<void>;
  markProfilePromptSeen: () => Promise<void>;
  saveProfile: (profile: OptionalProfile) => void;
}

let hydration: Promise<void> | null = null;

export const useSession = create<SessionState>((set, get) => ({
  profilePromptSeen: false,
  isHydrated: false,
  optionalProfile: {},

  hydrate: () => {
    if (!hydration) {
      hydration = (async () => {
        try {
          const storedSeen = await SecureStorage.getItem(PROFILE_PROMPT_KEY);
          // A value set in this run (before hydration finished) wins over the stored one.
          set({
            profilePromptSeen: get().profilePromptSeen || storedSeen === 'true',
            isHydrated: true,
          });
        } catch {
          set({ isHydrated: true });
        }
      })();
    }
    return hydration;
  },

  markProfilePromptSeen: async () => {
    set({ profilePromptSeen: true });
    await SecureStorage.setItem(PROFILE_PROMPT_KEY, 'true');
  },

  saveProfile: (optionalProfile) => set({ optionalProfile }),
}));

// The fields a student types live only in memory, for the signed-in student. Every way a session
// ends (sign-out, failed refresh) drops them, so the next student on this device never sees them.
useAuthStore.subscribe((now, before) => {
  if (before.isAuthenticated && !now.isAuthenticated) {
    useSession.getState().saveProfile({});
  }
});

export type LandingRoute = '/(onboarding)/complete-profile' | '/(tabs)';

/** Where a signed-in student lands: the profile prompt once, then Home. */
export function landingRouteAfterSignIn(
  state: Pick<SessionState, 'profilePromptSeen'>,
): LandingRoute {
  return state.profilePromptSeen ? '/(tabs)' : '/(onboarding)/complete-profile';
}
