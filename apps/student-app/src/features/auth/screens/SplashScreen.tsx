import { useRouter } from 'expo-router';
import LottieView from 'lottie-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Screen, useTheme, Text, Button } from '@school-erp/ui';
import { useSession } from '@/state/session';

/** Opening animation. Stays until the user presses Go, then opens the student login. */
export function SplashScreen() {
  const { t } = useTranslation(['auth', 'common']);
  const router = useRouter();
  const { colors, spacing, typography } = useTheme();

  useEffect(() => {
    void useSession.getState().hydrate();
  }, []);

  return (
    <Screen
      safeAreaEdges={['top', 'left', 'right', 'bottom']}
      contentContainerStyle={{ alignItems: 'center', justifyContent: 'center' }}
      footer={
        <Button
          testID="splash-go"
          label={t('splash.go')}
          size="lg"
          onPress={() => router.replace({ pathname: '/(auth)/login', params: { role: 'student' } })}
          style={{ marginHorizontal: spacing.xl, marginBottom: spacing.xl }}
        />
      }
    >
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('splash.logoA11y')}
        style={{ width: '100%', aspectRatio: 16 / 9 }}
      >
        <LottieView
          // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro bundles assets through require().
          source={require('../../../../assets/animations/splash.json')}
          autoPlay
          loop={false} // plays once, then the finished scene stays until Go
          speed={0.67} // slowed so it is easy to see
          style={{ width: '100%', height: '100%' }}
          webStyle={{ width: '100%', height: '100%' }}
        />
      </View>
      <Text
        style={{
          marginTop: spacing.base,
          color: colors.text,
          fontSize: typography.fontSizes.xl,
          fontWeight: typography.fontWeights.bold,
        }}
      >
        {t('common:app.name')}
      </Text>
    </Screen>
  );
}
