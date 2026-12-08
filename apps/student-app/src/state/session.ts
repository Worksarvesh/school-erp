import { create } from 'zustand';
import { SecureStorage, useAuthStore } from '@school-erp/mobile-core';
import type { BloodGroup, Gender } from '@/mock/student';

/**
 * Student-app UI session: whether the student has already seen the profile-completion prompt, and
 * the optional profile fields kept on this device.
 *
 * Sign-in itself (isAuthenticated, tokens) stays in @school-erp/mobile-core's useAuthStore, which
 * the root layout guard reads. "Prompt seen" is kept on the device per student, so the profile
 * prompt is shown once after each student's first login on it. V1 has only the Student role.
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

// Secure-store keys allow only letters, digits, '.', '-' and '_'; user ids are UUIDs.
const promptKey = (userId: string) => `student_app_profile_prompt_seen.${userId}`;

interface SessionState {
  profilePromptSeen: boolean;
  /** The student the flag above belongs to (null after a restart until the next sign-in). */
  promptUserId: string | null;
  optionalProfile: OptionalProfile;
  /** Reads this student's flag; call before storing the session so the landing route is right. */
  loadProfilePromptSeen: (userId: string) => Promise<void>;
  markProfilePromptSeen: () => Promise<void>;
  saveProfile: (profile: OptionalProfile) => void;
}

export const useSession = create<SessionState>((set, get) => ({
  profilePromptSeen: false,
  promptUserId: null,
  optionalProfile: {},

  loadProfilePromptSeen: async (userId) => {
    const stored = await SecureStorage.getItem(promptKey(userId)).catch(() => null);
    set({ profilePromptSeen: stored === 'true', promptUserId: userId });
  },

  markProfilePromptSeen: async () => {
    set({ profilePromptSeen: true });
    const userId = get().promptUserId;
    if (userId) await SecureStorage.setItem(promptKey(userId), 'true');
  },

  saveProfile: (optionalProfile) => set({ optionalProfile }),
}));

// The fields a student types live only in memory, for the signed-in student. Every way a session
// ends (sign-out, failed refresh) drops them, so the next student on this device never sees them.
useAuthStore.subscribe((now, before) => {
  if (before.isAuthenticated && !now.isAuthenticated) {
    useSession.setState({ optionalProfile: {}, profilePromptSeen: false, promptUserId: null });
  }
});

export type LandingRoute = '/(onboarding)/complete-profile' | '/(tabs)';

/** Where a signed-in student lands: the profile prompt once, then Home. */
export function landingRouteAfterSignIn(
  state: Pick<SessionState, 'profilePromptSeen'>,
): LandingRoute {
  return state.profilePromptSeen ? '/(tabs)' : '/(onboarding)/complete-profile';
}
