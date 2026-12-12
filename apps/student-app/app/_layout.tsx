import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, Screen, StateView, TextStyleAdjustContext, useTheme } from '@school-erp/ui';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { queryClient, useAuthStore } from '@school-erp/mobile-core';
import { landingRouteAfterSignIn, useSession } from '@/state/session';
import { isLive } from '@/core/api/live';
import { ServerWakingBanner } from '@/components/ServerWakingBanner';
import { isMockRoute, USE_MOCK_DATA_FOR_UNWIRED_SCREENS } from '@/config/mock-data';
import { FONT_ASSETS } from '@/theme/fonts';
import { i18n, useLanguage } from '@/i18n';
import { devanagariTextStyle } from '@/i18n/devanagari';

/** Temporary: the sample-data app opens straight on Home. With the school's server, sign in first. */
const SKIP_LOGIN = !isLive;

function RootNavigationGate() {
  const { isDark } = useTheme();
  const { t } = useTranslation();
  const segments = useSegments();
  const router = useRouter();

  const isHydrating = useAuthStore((state) => state.isHydrating);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const profilePromptSeen = useSession((state) => state.profilePromptSeen);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  // A font load error falls back to the system font instead of blocking the app.
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const fontsReady = fontsLoaded || fontError !== null;
  const languageHydrated = useLanguage((state) => state.isHydrated);

  useEffect(() => {
    hydrateSession();
    void useLanguage.getState().hydrate();
  }, [hydrateSession]);

  useEffect(() => {
    if (isHydrating) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (SKIP_LOGIN) {
      if (inAuthGroup) router.replace('/(tabs)');
    } else if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/splash');
    } else if (isAuthenticated && inAuthGroup) {
      // Signed in: the profile prompt once, then Home.
      // (onboarding) and (tabs) are never redirected, so a student can open the profile
      // screen themselves from the Profile tab.
      router.replace(landingRouteAfterSignIn({ profilePromptSeen }));
    } else if (!USE_MOCK_DATA_FOR_UNWIRED_SCREENS && isMockRoute(segments[0])) {
      router.replace('/coming-soon'); // screens not on the API yet, with sample data turned off
    }
  }, [isHydrating, isAuthenticated, profilePromptSeen, segments, router]);

  if (isHydrating || !fontsReady || !languageHydrated) {
    return (
      <Screen>
        <StateView state="loading" title={t('app.starting')} />
      </Screen>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        {/* Drilldown Push Screens (presentation: 'card') */}
        <Stack.Screen name="timetable" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="attendance" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen
          name="homework/index"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen name="homework/[id]" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen
          name="examinations/index"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="examinations/timetable"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="examinations/unit-tests"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="examinations/results"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="syllabus/index"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen name="syllabus/[id]" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen
          name="syllabus/chapter/[chapterId]"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen name="notices/index" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="notices/[id]" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="events" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="coming-soon" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen
          name="assignments/index"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="assignments/[id]"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen name="puzzle" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="sports" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen
          name="community/[id]"
          options={{ headerShown: false, presentation: 'card' }}
        />

        {/* Modals & Bottom Sheets */}
        <Stack.Screen
          name="notifications"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="forgot-password-modal"
          options={{
            headerShown: false,
            presentation: 'formSheet',
          }}
        />
      </Stack>
      <ServerWakingBanner />
    </>
  );
}

export default function RootLayout() {
  const language = useLanguage((state) => state.language);
  return (
    <I18nextProvider i18n={i18n}>
      <TextStyleAdjustContext.Provider value={language === 'en' ? null : devanagariTextStyle}>
        <QueryClientProvider client={queryClient}>
          {/* The approved design is light only: ignore the phone/browser dark mode. */}
          <ThemeProvider initialMode="light">
            <RootNavigationGate />
          </ThemeProvider>
        </QueryClientProvider>
      </TextStyleAdjustContext.Provider>
    </I18nextProvider>
  );
}
