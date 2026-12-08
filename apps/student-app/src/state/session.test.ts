/// <reference types="jest" />
import { useAuthStore } from '@school-erp/mobile-core';
import { landingRouteAfterSignIn, useSession } from './session';

describe('the fields a student types stay with that student', () => {
  it('are dropped when the session ends (sign-out or a failed refresh)', async () => {
    useAuthStore.setState({ isAuthenticated: true });
    useSession.getState().saveProfile({ hobbies: 'Chess', studentMobile: '9876500011' });
    // mobile-core's logout runs for both; it also empties the API cache (session-end.test.ts).
    await useAuthStore.getState().logout();
    expect(useSession.getState().optionalProfile).toEqual({});
  });

  it('are kept while the student stays signed in', () => {
    useAuthStore.setState({ isAuthenticated: true });
    useSession.getState().saveProfile({ hobbies: 'Chess' });
    useAuthStore.setState({ isAuthenticated: true });
    expect(useSession.getState().optionalProfile).toEqual({ hobbies: 'Chess' });
  });
});

describe('the profile prompt is shown once per student on this device', () => {
  it('a sibling signing in on the same phone still gets it', async () => {
    await useSession.getState().loadProfilePromptSeen('student-a');
    expect(landingRouteAfterSignIn(useSession.getState())).toBe('/(onboarding)/complete-profile');
    await useSession.getState().markProfilePromptSeen();

    useAuthStore.setState({ isAuthenticated: true });
    await useAuthStore.getState().logout();
    expect(useSession.getState().profilePromptSeen).toBe(false);

    await useSession.getState().loadProfilePromptSeen('student-b');
    expect(landingRouteAfterSignIn(useSession.getState())).toBe('/(onboarding)/complete-profile');

    await useSession.getState().loadProfilePromptSeen('student-a');
    expect(landingRouteAfterSignIn(useSession.getState())).toBe('/(tabs)');
  });
});
