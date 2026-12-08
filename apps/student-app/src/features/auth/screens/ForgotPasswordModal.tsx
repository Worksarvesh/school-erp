import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen, Header, Card, Button, useTheme, StyleSheet, Text } from '@school-erp/ui';

export function ForgotPasswordModal() {
  const { t } = useTranslation('auth');
  const { colors, spacing, typography } = useTheme();
  const router = useRouter();

  return (
    <Screen
      header={<Header title={t('forgot.title')} showBack onBack={() => router.back()} />}
      scrollable
      contentContainerStyle={{ padding: spacing.base }}
    >
      <Card variant="outlined" style={{ padding: spacing.lg, marginVertical: spacing.md }}>
        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              fontSize: typography.fontSizes.lg,
              fontWeight: typography.fontWeights.semibold,
              marginBottom: spacing.sm,
            },
          ]}
        >
          {t('forgot.heading')}
        </Text>
        <Text
          style={[
            styles.body,
            {
              color: colors.textSecondary,
              fontSize: typography.fontSizes.base,
              lineHeight: typography.lineHeights.relaxed,
              marginBottom: spacing.base,
            },
          ]}
        >
          {t('forgot.body')}
        </Text>

        <Text
          style={[
            styles.subtitle,
            {
              color: colors.text,
              fontSize: typography.fontSizes.base,
              fontWeight: typography.fontWeights.medium,
              marginBottom: spacing.xs,
            },
          ]}
        >
          {t('forgot.howTo')}
        </Text>
        <Text
          style={[
            styles.listItem,
            {
              color: colors.textSecondary,
              fontSize: typography.fontSizes.sm,
              lineHeight: typography.lineHeights.normal,
              marginBottom: spacing.xs,
            },
          ]}
        >
          {t('forgot.step1')}
        </Text>
        <Text
          style={[
            styles.listItem,
            {
              color: colors.textSecondary,
              fontSize: typography.fontSizes.sm,
              lineHeight: typography.lineHeights.normal,
              marginBottom: spacing.xs,
            },
          ]}
        >
          {t('forgot.step2')}
        </Text>
        <Text
          style={[
            styles.listItem,
            {
              color: colors.textSecondary,
              fontSize: typography.fontSizes.sm,
              lineHeight: typography.lineHeights.normal,
            },
          ]}
        >
          {t('forgot.step3')}
        </Text>
      </Card>

      <Button
        label={t('forgot.returnToSignIn')}
        variant="primary"
        size="lg"
        onPress={() => router.back()}
        style={{ marginTop: spacing.md }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {},
  subtitle: {},
  body: {},
  listItem: {},
});
