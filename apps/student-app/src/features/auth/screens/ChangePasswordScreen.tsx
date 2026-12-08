import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, scaled } from '@school-erp/ui';
import { useValidationText } from '@/i18n';
import { AUTH, AuthButton, AuthField, AuthShell } from '../components/AuthKit';
import { completePasswordChange, usePendingSignIn } from '../signIn';
import { fieldErrors, newPasswordSchema, PASSWORD_MIN_LENGTH } from '../validation';

/**
 * First sign-in with a temporary password: the student must choose a new one before the session
 * is stored (POST /v1/auth/password/change). Back, or a failure, returns to the sign-in screen.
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
    </AuthShell>
  );
}
