import { ApiError } from '@school-erp/api-client';
import { isLanguage, type Language } from '@school-erp/i18n';
import { create } from 'zustand';
import { useAuthStore } from '@school-erp/mobile-core';
import { studentApi, toSession } from '@/api/studentApi';
import type { SignInResult } from '@/api/types';
import { useLanguage } from '@/i18n';
import { useSession } from '@/state/session';

/**
 * A sign-in on a temporary password: the student sets their own or, until `expiresAt`, skips that
 * for now. Held in memory only, never on the device: closing the app before either means signing
 * in again.
 */
interface PendingSignIn {
  pending: { result: SignInResult; currentPassword: string; expiresAt: string | null } | null;
  set: (pending: PendingSignIn['pending']) => void;
}
export const usePendingSignIn = create<PendingSignIn>((set) => ({
  pending: null,
  set: (pending) => set({ pending }),
}));

/**
 * After a correct password: refuses an account that is not a student (staff; V1 has only the
 * Student role), applies the account's language (or saves the one picked on
 * the sign-in screen to the account), then stores the session, unless a new password is needed
 * first. Returns where the sign-in stands.
 */
export async function finishSignIn(
  result: SignInResult,
  currentPassword: string,
): Promise<'signed-in' | 'change-password'> {
  const auth = { headers: { Authorization: `Bearer ${result.accessToken}` } };
  const me = await studentApi.me(auth);
  if (!me.schools.some((s) => s.roles.includes('student'))) {
    // Nothing is stored; the server session ends before the message shows. If that call fails
    // (offline), the unused session simply expires.
    await studentApi.endSession(auth).catch(() => undefined);
    throw new ApiError(403, { code: 'not_a_student', message: 'This app is for students' });
  }
  const server = isLanguage(me.preferredLanguage) ? me.preferredLanguage : null;
  const language = await useLanguage.getState().afterSignIn(server);
  if (language.saveToServer) {
    await studentApi
      .savePreferredLanguage(language.language as Language, auth)
      .catch(() => undefined);
  }
  if (result.mustChangePassword) {
    usePendingSignIn
      .getState()
      .set({ result, currentPassword, expiresAt: me.temporaryPasswordExpiresAt ?? null });
    return 'change-password';
  }
  await storeSession(result);
  return 'signed-in';
}

/** Replaces the temporary password, then stores the session (this device stays signed in). */
export async function completePasswordChange(newPassword: string): Promise<void> {
  const pending = usePendingSignIn.getState().pending;
  if (!pending) {
    throw new Error('no pending sign-in');
  }
  await studentApi.changePassword(pending.currentPassword, newPassword, {
    headers: { Authorization: `Bearer ${pending.result.accessToken}` },
  });
  usePendingSignIn.getState().set(null);
  await storeSession(pending.result);
}

/** "Skip for now": keeps the temporary password (until it expires), then stores the session. */
export async function skipPasswordChange(): Promise<void> {
  const pending = usePendingSignIn.getState().pending;
  if (!pending) {
    throw new Error('no pending sign-in');
  }
  await studentApi.skipPasswordChange({
    headers: { Authorization: `Bearer ${pending.result.accessToken}` },
  });
  usePendingSignIn.getState().set(null);
  await storeSession(pending.result);
}

/** This student's "profile prompt shown" flag first, so the landing route uses it. */
async function storeSession(result: SignInResult): Promise<void> {
  await useSession.getState().loadProfilePromptSeen(result.user.id);
  await useAuthStore.getState().setSession(toSession(result));
}
