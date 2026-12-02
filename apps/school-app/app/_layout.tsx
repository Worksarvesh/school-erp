import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { View } from 'react-native';
import { queryClient, useAuthStore } from '@school-erp/mobile-core';
import { Button, ConfirmHost, Loading, StaffThemeProvider, T, ToastHost, useT } from '@/ui';
import { signOut, useSession } from '@/state/session';

/**
 * Route guard (UX only; the API checks every request):
 * signed out -> (auth) · temporary password -> change it first · principal still registering
 * (no school yet) -> registration status · otherwise -> the signed-in app.
 */
function Gate() {
  const segments = useSegments() as string[];
  const router = useRouter();
  const { c } = useT();
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hydrateAuth = useAuthStore((s) => s.hydrateSession);
  const { isHydrated, me, memberships, mustChangePassword } = useSession();

  useEffect(() => {
    void hydrateAuth().then(() => useSession.getState().hydrate());
  }, [hydrateAuth]);

  const group = segments[0];
  const page = segments[1];

  useEffect(() => {
    if (isHydrating || !isHydrated) return;
    if (!isAuthenticated) {
      const needsAuth =
        group !== '(auth)' || ['change-password', 'register', 'pending'].includes(page ?? '');
      if (needsAuth) router.replace('/(auth)/welcome');
      return;
    }
    if (!me) return; // signed in but /v1/me failed: the offline view below offers a retry
    if (mustChangePassword) {
      if (page !== 'change-password') router.replace('/(auth)/change-password');
      return;
    }
    if (memberships.length === 0) {
      if (me.phone) {
        if (page !== 'register' && page !== 'pending') router.replace('/(auth)/pending');
      }
      return;
    }
    if (group !== '(app)') router.replace('/(app)/(tabs)/home');
  }, [
    isHydrating,
    isHydrated,
    isAuthenticated,
    me,
    memberships.length,
    mustChangePassword,
    group,
    page,
    router,
  ]);

  if (isHydrating || !isHydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}>
        <Loading text="Starting…" />
      </View>
    );
  }

  if (isAuthenticated && !me) {
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: 24, gap: 12 }}
      >
        <T serif size={22} center>
          Can’t reach the school server
        </T>
        <T tone="mut" center>
          Check your internet connection and try again.
        </T>
        <Button
          label="Try again"
          onPress={() =>
            void useSession
              .getState()
              .refresh()
              .catch(() => undefined)
          }
        />
        <Button label="Sign out" variant="ghost" onPress={() => void signOut()} />
      </View>
    );
  }

  if (isAuthenticated && me && !mustChangePassword && memberships.length === 0 && !me.phone) {
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: 24, gap: 12 }}
      >
        <T serif size={22} center>
          No staff access
        </T>
        <T tone="mut" center>
          This account is not an active staff member of any school. Ask your school admin.
        </T>
        <Button label="Sign out" onPress={() => void signOut()} />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
      <ToastHost />
      <ConfirmHost />
    </>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StaffThemeProvider>
        <Gate />
      </StaffThemeProvider>
    </QueryClientProvider>
  );
}
