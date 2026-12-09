import { useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, Phone, User } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text, scaled } from '@school-erp/ui';
import { useAuthStore } from '@school-erp/mobile-core';
import { isLive, signInStudent } from '@/core/api/live';
import { mockSignInResponse } from '@/mock/auth';
import { MOCK_UNREGISTERED_PARENT_MOBILE } from '@/mock/student';
import type { AppRole } from '@/state/session';
import { useSession } from '@/state/session';
import { useValidationText, useLanguage } from '@/i18n';
import { AUTH, AuthButton, AuthField, AuthLink, AuthShell } from '../components/AuthKit';
import {
  fieldErrors,
  normalizeMobile,
  parentLoginSchema,
  PASSWORD_MIN_LENGTH,
  studentLoginSchema,
} from '../validation';

/**
 * "Login To your Account" (V1.2), role-aware:
 * - Student: school-issued username + password. "Forgot Password?" goes to Contact School Admin
 *   (no self-service reset; ForgotPasswordModal is not used).
 * - Parent: registered mobile (+91) + "Send OTP", then the OTP screen. No password.
 * MOCK: no network. Any non-empty student credentials succeed. Parent mobile
 * MOCK_UNREGISTERED_PARENT_MOBILE (9000000000) has no account.
 *
 * After sign-in the root layout guard moves the user out of (auth) to the landing route.
 */
export function RoleAwareLoginScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const sessionRole = useSession((s) => s.role);
  const role: AppRole =
    params.role === 'parent' || (!params.role && sessionRole === 'parent') ? 'parent' : 'student';

  return role === 'parent' ? <ParentLogin /> : <StudentLogin />;
}

function StudentLogin() {
  const { t } = useTranslation('auth');
  const vt = useValidationText();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const [failure, setFailure] = useState<'wrong' | 'notStudent' | null>(null);

  /** Validates one field when the user leaves it, so errors show before pressing Sign in. */
  const validateField = (field: 'username' | 'password', value: string) => {
    // With the school's server, the server decides which passwords are right.
    if (isLive) return;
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
    if (!isLive && !result.success) {
      setErrors(fieldErrors(result.error));
      return;
    }
    if (isLive && (!username.trim() || !password)) return;
    setErrors({});
    setFailure(null);
    setLoading(true);
    try {
      const signedIn = isLive
        ? await signInStudent(username.trim(), password)
        : mockSignInResponse('student');
      if (!signedIn) {
        setFailure('notStudent');
        return;
      }
      const session = useSession.getState();
      await session.hydrate();
      await session.selectRole('student');
      await useLanguage.getState().afterSignIn();
      await setSession(signedIn);
    } catch {
      setFailure('wrong');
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
        error={vt(errors.password, { min: PASSWORD_MIN_LENGTH })}
      />
      {failure ? (
        <View accessibilityLiveRegion="polite" style={{ marginBottom: 12 }}>
          <Text style={{ color: AUTH.error, fontSize: 13 }}>
            {failure === 'wrong' ? t('login.failed') : t('login.notStudent')}
          </Text>
        </View>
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

function ParentLogin() {
  const { t } = useTranslation('auth');
  const vt = useValidationText();
  const router = useRouter();
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [noAccount, setNoAccount] = useState(false);

  const onSendOtp = () => {
    const result = parentLoginSchema.safeParse({ mobile });
    if (!result.success) {
      setError(fieldErrors(result.error).mobile);
      setNoAccount(false);
      return;
    }
    setError(undefined);
    if (result.data.mobile === MOCK_UNREGISTERED_PARENT_MOBILE) {
      setNoAccount(true);
      return;
    }
    setNoAccount(false);
    void useSession.getState().selectRole('parent');
    router.push({ pathname: '/(auth)/otp', params: { mobile: result.data.mobile } });
  };

  return (
    <AuthShell
      title={t('login.title')}
      subtitle={t('login.parentSubtitle')}
      onBack={() => router.replace('/(auth)/role-select')}
    >
      <AuthField
        testID="mobile"
        label={t('login.mobile')}
        placeholder={t('login.mobilePlaceholder')}
        icon={<Phone size={scaled(22)} color={AUTH.icon} />}
        keyboardType="number-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        maxLength={10}
        returnKeyType="done"
        value={mobile}
        onChangeText={(text) => {
          setMobile(normalizeMobile(text).replace(/\D/g, ''));
          setNoAccount(false);
        }}
        onSubmitEditing={onSendOtp}
        error={vt(error)}
      />

      {noAccount ? (
        <View testID="no-account" accessibilityLiveRegion="polite" style={{ marginBottom: 18 }}>
          <Text style={{ color: AUTH.error, fontSize: 13, marginBottom: 6 }}>
            {t('login.noAccount')}
          </Text>
          <AuthLink
            testID="contact-school"
            label={t('login.contactSchool')}
            onPress={() =>
              router.push({ pathname: '/(auth)/contact-admin', params: { reason: 'no-account' } })
            }
          />
        </View>
      ) : null}

      <AuthButton testID="send-otp" label={t('login.sendOtp')} trailingArrow onPress={onSendOtp} />
    </AuthShell>
  );
}
