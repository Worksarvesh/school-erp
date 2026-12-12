import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, scaled } from '@school-erp/ui';
import { useFormat, useValidationText } from '@/i18n';
import { AUTH, AuthButton, AuthField, AuthLink, AuthShell } from '../components/AuthKit';
import { completePasswordChange, skipPasswordChange, usePendingSignIn } from '../signIn';
import { fieldErrors, newPasswordSchema, PASSWORD_MIN_LENGTH } from '../validation';

/**
 * First sign-in with a temporary password: the student chooses their own (POST /v1/me/password) or,
 * while the temporary one has not expired, skips that for now (POST /v1/me/password/skip); either
 * stores the session. Back returns to the sign-in screen.
 */
export function ChangePasswordScreen() {
  const { t } = useTranslation('auth');
  const vt = useValidationText();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const f = useFormat();
  const expiresAt = usePendingSignIn((s) => s.pending?.expiresAt ?? null);
  const canSkip = expiresAt !== null && new Date(expiresAt).getTime() > Date.now();

  const back = () => {
    usePendingSignIn.getState().set(null);
    router.replace('/(auth)/login');
  };

  const onSubmit = async () => {
    const result = newPasswordSchema.safeParse({ password, confirm });
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      return;
    }
    setErrors({});
    setFailed(false);
    setLoading(true);
    try {
      await completePasswordChange(result.data.password); // the root guard then leaves (auth)
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const onSkip = async () => {
    setFailed(false);
    setLoading(true);
    try {
      await skipPasswordChange(); // the root guard then leaves (auth)
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('password.title')} subtitle={t('password.subtitle')} onBack={back}>
      <AuthField
        testID="new-password"
        label={t('password.new')}
        placeholder={t('password.newPlaceholder', { min: PASSWORD_MIN_LENGTH })}
        icon={<Lock size={scaled(22)} color={AUTH.icon} />}
        isPassword
        textContentType="newPassword"
        value={password}
        onChangeText={setPassword}
        error={vt(errors.password)}
      />
      <AuthField
        testID="confirm-password"
        label={t('password.confirm')}
        placeholder={t('password.confirmPlaceholder')}
        icon={<Lock size={scaled(22)} color={AUTH.icon} />}
        isPassword
        textContentType="newPassword"
        value={confirm}
        onChangeText={setConfirm}
        onSubmitEditing={() => void onSubmit()}
        error={vt(errors.confirm)}
      />
      {failed ? (
        <Text
          testID="change-password-error"
          accessibilityLiveRegion="polite"
          style={{ color: AUTH.error, fontSize: 13, marginBottom: 12 }}
        >
          {t('password.failed')}
        </Text>
      ) : null}
      <AuthButton
        testID="change-password"
        label={t('password.submit')}
        loading={loading}
        onPress={() => void onSubmit()}
      />
      {canSkip ? (
        <>
          <Text testID="skip-note" style={{ color: AUTH.subtitle, fontSize: 13, marginTop: 16 }}>
            {t('password.skipNote', {
              date: f.date(expiresAt, { day: 'numeric', month: 'long', year: 'numeric' }),
            })}
          </Text>
          <AuthLink
            testID="skip-password"
            label={t('password.skip')}
            onPress={() => void (loading ? undefined : onSkip())}
          />
        </>
      ) : null}
    </AuthShell>
  );
}
