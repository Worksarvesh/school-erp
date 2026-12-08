import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance, TextInputKeyPressEvent } from 'react-native';
import { Pressable, TextInput, View } from 'react-native';
import { Button, Screen, useTheme, Text, MAX_FONT_SCALE } from '@school-erp/ui';
import { useAuthStore } from '@school-erp/mobile-core';
import { OTP_RESEND_COOLDOWN_SECONDS } from '@school-erp/shared-types';
import { mockSignInResponse } from '@/mock/auth';
import { useLanguage } from '@/i18n';
import { useSession } from '@/state/session';
import { formatMobile, isCompleteOtp, OTP_LENGTH } from '../validation';

const emptyDigits = () => Array.from({ length: OTP_LENGTH }, () => '');

/**
 * Parent one-time code: 6 boxes with auto-advance, a 40 s resend timer, and Verify enabled once
 * all 6 digits are entered. MOCK: no code is sent and any 6 digits sign in.
 * After sign-in the root layout guard moves the parent to Home (parents never see profile completion).
 */
export function OtpScreen() {
  const { t } = useTranslation('auth');
  const router = useRouter();
  const { colors, spacing, radii, typography } = useTheme();
  const { mobile = '' } = useLocalSearchParams<{ mobile?: string }>();
  const setSession = useAuthStore((s) => s.setSession);
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [secondsLeft, setSecondsLeft] = useState(OTP_RESEND_COOLDOWN_SECONDS);
  const [focused, setFocused] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputs = useRef<(TextInputInstance | null)[]>([]);

  const code = digits.join('');
  const complete = isCompleteOtp(code);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const focusBox = (index: number) =>
    inputs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))]?.focus();

  const onChangeBox = (index: number, text: string) => {
    const clean = text.replace(/\D/g, '');
    setDigits((prev) => {
      const next = [...prev];
      if (clean.length <= 1) {
        next[index] = clean;
      } else {
        // Pasted or autofilled code: spread it across the boxes from this one.
        clean
          .slice(0, OTP_LENGTH - index)
          .split('')
          .forEach((d, i) => {
            next[index + i] = d;
          });
      }
      return next;
    });
    if (clean.length === 1 && index < OTP_LENGTH - 1) focusBox(index + 1);
    if (clean.length > 1) focusBox(index + clean.length);
  };

  const onKeyPress = (index: number, e: TextInputKeyPressEvent) => {
    if (e.nativeEvent.key === 'Backspace' && digits[index] === '' && index > 0) {
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = '';
        return next;
      });
      focusBox(index - 1);
    }
  };

  const onResend = () => {
    if (secondsLeft > 0) return;
    setDigits(emptyDigits());
    // TODO(otp api): parent OTP is mock today. When it calls POST /v1/auth/otp/request, start the
    // timer at error.retryAfterSeconds on 429 otp_resend_too_soon (the earlier code stays valid).
    setSecondsLeft(OTP_RESEND_COOLDOWN_SECONDS);
    focusBox(0);
  };

  const onVerify = async () => {
    if (!complete) return;
    setLoading(true);
    try {
      const session = useSession.getState();
      await session.hydrate();
      await session.selectRole('parent');
      await useLanguage.getState().afterSignIn();
      await setSession(mockSignInResponse('parent'));
    } finally {
      setLoading(false);
    }
  };

  const timerLabel = `0:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <Screen
      scrollable
      contentContainerStyle={{ padding: spacing.xl }}
      footer={
        <View style={{ padding: spacing.xl }}>
          <Button
            testID="verify-otp"
            label={t('otp.verify')}
            size="lg"
            disabled={!complete}
            loading={loading}
            onPress={() => void onVerify()}
          />
        </View>
      }
    >
      <View style={{ alignItems: 'center', gap: spacing.sm, marginTop: spacing['2xl'] }}>
        <Text
          accessibilityRole="header"
          style={{
            color: colors.text,
            fontSize: typography.fontSizes['2xl'],
            fontWeight: typography.fontWeights.bold,
            textAlign: 'center',
          }}
        >
          {t('otp.title')}
        </Text>
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: typography.fontSizes.sm,
            textAlign: 'center',
          }}
        >
          {t('otp.sentTo', { length: OTP_LENGTH, mobile: formatMobile(mobile) })}
        </Text>
      </View>

      <View
        accessibilityLabel={t('otp.codeA11y', { length: OTP_LENGTH })}
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: spacing.sm,
          marginTop: spacing['2xl'],
        }}
      >
        {digits.map((digit, index) => (
          <TextInput
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            key={index}
            ref={(el) => {
              inputs.current[index] = el;
            }}
            testID={`otp-${index}`}
            accessibilityLabel={t('otp.digitA11y', { index: index + 1, length: OTP_LENGTH })}
            value={digit}
            onChangeText={(text) => onChangeBox(index, text)}
            onKeyPress={(e) => onKeyPress(index, e)}
            onFocus={() => setFocused(index)}
            keyboardType="number-pad"
            textContentType={index === 0 ? 'oneTimeCode' : 'none'}
            autoComplete={index === 0 ? 'sms-otp' : 'off'}
            autoFocus={index === 0}
            maxLength={index === 0 ? OTP_LENGTH : 1}
            selectTextOnFocus
            style={{
              flex: 1,
              height: 52,
              borderWidth: 1.5,
              borderRadius: radii.md,
              borderColor: focused === index ? colors.borderFocus : colors.border,
              backgroundColor: colors.surface,
              color: colors.text,
              fontSize: typography.fontSizes.xl,
              fontWeight: typography.fontWeights.semibold,
              textAlign: 'center',
            }}
          />
        ))}
      </View>

      <Text
        style={{
          marginTop: spacing.md,
          color: colors.textSecondary,
          fontSize: typography.fontSizes.xs,
        }}
      >
        {t('otp.demo', { length: OTP_LENGTH })}
      </Text>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: spacing.base,
        }}
      >
        <Pressable
          testID="resend-otp"
          accessibilityRole="button"
          accessibilityState={{ disabled: secondsLeft > 0 }}
          accessibilityLabel={
            secondsLeft > 0 ? t('otp.resendInSeconds', { count: secondsLeft }) : t('otp.resend')
          }
          disabled={secondsLeft > 0}
          onPress={onResend}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text
            style={{
              color: secondsLeft > 0 ? colors.textMuted : colors.primary,
              fontSize: typography.fontSizes.sm,
              fontWeight: typography.fontWeights.medium,
            }}
          >
            {secondsLeft > 0 ? t('otp.resendIn', { time: timerLabel }) : t('otp.resend')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('otp.changeNumberA11y')}
          onPress={() => router.back()}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text
            style={{
              color: colors.primary,
              fontSize: typography.fontSizes.sm,
              fontWeight: typography.fontWeights.medium,
            }}
          >
            {t('otp.changeNumber')}
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
