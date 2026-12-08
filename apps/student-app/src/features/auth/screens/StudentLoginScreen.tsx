import { useRouter } from 'expo-router';
import { Lock, User } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, scaled } from '@school-erp/ui';
import { errorCode, studentApi } from '@/api/studentApi';
import { useValidationText } from '@/i18n';
import { AUTH, AuthButton, AuthField, AuthLink, AuthShell } from '../components/AuthKit';
import { finishSignIn } from '../signIn';
import { fieldErrors, studentLoginSchema } from '../validation';

/** Sign-in failure messages (auth.json); one text for a wrong username and a wrong password. */
export function signInError(
  code: string,
): 'login.invalid' | 'login.tooMany' | 'login.network' | 'login.notStudent' {
  if (code === 'not_a_student') return 'login.notStudent';
  if (code === 'too_many_requests') return 'login.tooMany';
  if (code === 'network') return 'login.network';
  return 'login.invalid';
}

/**
 * "Login To your Account" (V1.2): the school-issued username + password (POST /v1/auth/login).
 * A temporary password goes to the change-password screen first. "Forgot Password?" goes to
 * Contact School Admin. V1 has only the Student role (no parent sign-in).
 *
 * After sign-in the root layout guard moves the user out of (auth) to the landing route.
 */
export function StudentLoginScreen() {
  const { t } = useTranslation('auth');
  const vt = useValidationText();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  /** Validates one field when the user leaves it, so errors show before pressing Sign in. */
  const validateField = (field: 'username' | 'password', value: string) => {
    const result = studentLoginSchema.safeParse({ username, password, [field]: value });
    const message = result.success ? undefined : fieldErrors(result.error)[field];
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  const clearError = (field: 'username' | 'password') =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const onSubmit = async () => {
    const result = studentLoginSchema.safeParse({ username, password });
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      return;
    }
    setErrors({});
    setFailed(null);
    setLoading(true);
    try {
      const signedIn = await studentApi.signIn(result.data.username, result.data.password);
      const next = await finishSignIn(signedIn, result.data.password);
      if (next === 'change-password') router.replace('/(auth)/change-password');
    } catch (error) {
      setFailed(t(signInError(errorCode(error))));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('login.title')} subtitle={t('login.studentSubtitle')}>
      <AuthField
        testID="username"
        label={t('login.username')}
        placeholder={t('login.usernamePlaceholder')}
        icon={<User size={scaled(22)} color={AUTH.icon} />}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="username"
        returnKeyType="next"
        value={username}
        onChangeText={(t) => {
          setUsername(t.toLowerCase());
          clearError('username');
        }}
        onBlur={() => validateField('username', username)}
        error={vt(errors.username)}
      />
      <AuthField
        testID="password"
        label={t('login.password')}
        placeholder={t('login.passwordPlaceholder')}
        icon={<Lock size={scaled(22)} color={AUTH.icon} />}
        isPassword
        textContentType="password"
        returnKeyType="done"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          clearError('password');
        }}
        onBlur={() => validateField('password', password)}
        onSubmitEditing={() => void onSubmit()}
        error={vt(errors.password)}
      />
      {failed ? (
        <Text
          testID="sign-in-error"
          accessibilityLiveRegion="polite"
          style={{ color: AUTH.error, fontSize: 13, marginBottom: 12 }}
        >
          {failed}
        </Text>
      ) : null}
      <AuthLink
        testID="forgot-password"
        label={t('login.forgotPassword')}
        a11yLabel={t('login.forgotPasswordA11y')}
        onPress={() => router.push('/(auth)/contact-admin')}
      />
      <AuthButton
        testID="sign-in"
        label={t('login.signIn')}
        loading={loading}
        onPress={() => void onSubmit()}
      />
    </AuthShell>
  );
}
