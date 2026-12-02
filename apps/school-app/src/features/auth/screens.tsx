import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { authApi, storeTokens } from '@/core/api/services';
import { errorMessage, isApiError } from '@/core/api/http';
import type { DirectorySchool, LoginResult, VerificationRequest } from '@/core/api/types';
import { signOut, useSession } from '@/state/session';
import {
  Banner,
  Button,
  Card,
  Code,
  Field,
  Icon,
  Input,
  Loading,
  Row,
  SearchBar,
  T,
  fonts,
  toast,
  useT,
} from '@/ui';
import { AuthPage, BRAND } from './AuthPage';

/** Stores the tokens, loads /v1/me; the root guard then opens the right place. */
async function completeSignIn(result: LoginResult) {
  await storeTokens(result);
  await useSession.getState().refresh();
}

// Welcome -----------------------------------------------------------------------------------------

export function WelcomeScreen() {
  const router = useRouter();
  const { c } = useT();
  return (
    <AuthPage
      back={false}
      title={`Welcome to ${BRAND.name}`}
      sub="The school app for principals, vice principals, admins, teachers and staff."
    >
      <Card pad style={{ alignItems: 'center', paddingVertical: 28 }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            borderWidth: 2,
            borderColor: c.brass,
            backgroundColor: c.hdr,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14,
          }}
        >
          <Icon name="school" size={34} color="#F1D9A5" />
        </View>
        <T serif size={20} center>
          Run your school from your phone
        </T>
        <T tone="mut" center style={{ marginTop: 6 }}>
          Attendance, approvals, timetables, results and notices in one place.
        </T>
      </Card>
      <Button
        label="Get started"
        onPress={() => router.push('/(auth)/role')}
        testID="welcome-start"
      />
    </AuthPage>
  );
}

// Role --------------------------------------------------------------------------------------------

const ROLE_CHOICES = [
  {
    key: 'principal',
    label: 'Principal',
    desc: 'Sign in with your mobile number, or register your school',
    icon: 'school',
  },
  {
    key: 'vp',
    label: 'Vice Principal',
    desc: 'Sign in with the username from your Principal',
    icon: 'shield',
  },
  {
    key: 'admin',
    label: 'Admin',
    desc: 'Sign in with the username from your Principal',
    icon: 'briefcase',
  },
  {
    key: 'teacher',
    label: 'Teaching Staff',
    desc: 'Sign in with the username from your school admin',
    icon: 'book',
  },
  {
    key: 'staff',
    label: 'Non-Teaching Staff',
    desc: 'Sign in with the username from your school admin',
    icon: 'badge',
  },
] as const;

export function RoleScreen() {
  const router = useRouter();
  const setLoginPath = useSession((s) => s.setLoginPath);
  return (
    <AuthPage title="Who is signing in?" sub="Choose your role in the school.">
      <Card>
        {ROLE_CHOICES.map((r, i) => (
          <Row
            key={r.key}
            icon={r.icon}
            title={r.label}
            desc={r.desc}
            last={i === ROLE_CHOICES.length - 1}
            testID={`role-${r.key}`}
            onPress={() => {
              setLoginPath(r.key === 'principal' ? 'principal' : 'staff');
              router.push(
                r.key === 'principal'
                  ? '/(auth)/principal-phone'
                  : { pathname: '/(auth)/login', params: { role: r.key } },
              );
            }}
          />
        ))}
      </Card>
    </AuthPage>
  );
}

// Principal: mobile + OTP -------------------------------------------------------------------------

export function PrincipalPhoneScreen() {
  const router = useRouter();
  const setPendingMobile = useSession((s) => s.setPendingMobile);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const valid = /^[6-9]\d{9}$/.test(phone);
  const submit = async () => {
    if (!valid) {
      setError('Enter a 10-digit mobile number starting with 6, 7, 8 or 9.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await authApi.requestOtp(phone);
      setPendingMobile(phone);
      router.push('/(auth)/principal-otp');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthPage
      title="Enter your mobile number"
      sub="We send a 6-digit code to this number. New principals register their school after verifying it."
      footer={
        <Button
          label="Send code"
          onPress={() => void submit()}
          loading={busy}
          disabled={!phone}
          testID="phone-submit"
        />
      }
    >
      <Field label="Mobile number" error={error}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View
            style={{
              justifyContent: 'center',
              paddingHorizontal: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#0000',
            }}
          >
            <T weight="600">+91</T>
          </View>
          <View style={{ flex: 1 }}>
            <Input
              value={phone}
              onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
              keyboard="phone-pad"
              placeholder="98765 43210"
              error={!!error}
              onSubmit={() => void submit()}
              testID="phone-input"
            />
          </View>
        </View>
      </Field>
    </AuthPage>
  );
}

export function PrincipalOtpScreen() {
  const router = useRouter();
  const { c } = useT();
  const phone = useSession((s) => s.pendingMobile) ?? '';
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(30);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!phone) router.replace('/(auth)/principal-phone');
  }, [phone, router]);
  useEffect(() => {
    const t = setInterval(() => setWait((w) => (w > 0 ? w - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const verify = async (value = code) => {
    if (!/^\d{6}$/.test(value)) return;
    setBusy(true);
    setError(null);
    try {
      await completeSignIn(await authApi.verifyOtp(phone, value));
    } catch (e) {
      setError(errorMessage(e));
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthPage
      title="Verify your number"
      sub={`Enter the 6-digit code sent to +91 ${phone.slice(0, 5)} ${phone.slice(5)}.`}
      footer={
        <Button
          label="Verify"
          onPress={() => void verify()}
          loading={busy}
          disabled={code.length !== 6}
          testID="otp-submit"
        />
      }
    >
      <Pressable
        onPress={() => input.current?.focus()}
        style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 8 }}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <View
            key={i}
            style={{
              width: 46,
              height: 54,
              borderRadius: 10,
              borderWidth: 1.5,
              borderColor: error ? c.bad : i === code.length ? c.c1 : c.line,
              backgroundColor: c.card,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T size={22} weight="700">
              {code[i] ?? ''}
            </T>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        autoFocus
        onChangeText={(v) => {
          const next = v.replace(/\D/g, '').slice(0, 6);
          setCode(next);
          setError(null);
          if (next.length === 6) void verify(next);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        accessibilityLabel="6-digit code"
        testID="otp-input"
        style={{ position: 'absolute', opacity: 0, height: 1, width: 1, fontFamily: fonts.sans }}
      />
      {error ? (
        <T tone="bad" center style={{ marginTop: 8 }}>
          {error}
        </T>
      ) : null}
      <View style={{ alignItems: 'center', marginTop: 16 }}>
        <Pressable
          disabled={wait > 0}
          onPress={async () => {
            try {
              await authApi.requestOtp(phone);
              setWait(30);
              toast('A new code is on its way');
            } catch (e) {
              setError(errorMessage(e));
            }
          }}
        >
          <T weight="600" tone={wait > 0 ? 'mut' : 'c1'}>
            {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
          </T>
        </Pressable>
      </View>
      {__DEV__ ? (
        <Banner
          tone="info"
          text="Local development: SMS is not connected yet. The code is 999999 (OTP_FIXED_CODE)."
        />
      ) : null}
    </AuthPage>
  );
}

// Staff: username + password ----------------------------------------------------------------------

const ROLE_TITLES: Record<string, { title: string; example: string; from: string }> = {
  vp: { title: 'Vice Principal sign in', example: 'SCH0001VP0001', from: 'your Principal' },
  admin: { title: 'Admin sign in', example: 'SCH0001A0001', from: 'your Principal' },
  teacher: { title: 'Teaching staff sign in', example: 'SCH0001TS0001', from: 'your school admin' },
  staff: {
    title: 'Non-teaching staff sign in',
    example: 'SCH0001NTS0001',
    from: 'your school admin',
  },
};

export function StaffLoginScreen() {
  const router = useRouter();
  const { role = 'teacher' } = useLocalSearchParams<{ role?: string }>();
  const meta = ROLE_TITLES[role] ?? ROLE_TITLES.teacher!;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await completeSignIn(await authApi.login(username.trim(), password));
    } catch (e) {
      // Same message for an unknown username and a wrong password.
      setError(isApiError(e, 401) ? 'Invalid username or password.' : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthPage
      title={meta.title}
      sub={`Use the username and password you received from ${meta.from}.`}
      footer={
        <Button
          label="Sign in"
          onPress={() => void submit()}
          loading={busy}
          testID="login-submit"
        />
      }
    >
      <Field label="Username">
        <Input
          value={username}
          onChange={(v) => setUsername(v.toUpperCase())}
          placeholder={`e.g. ${meta.example}`}
          autoCapitalize="characters"
          testID="login-username"
        />
      </Field>
      <Field label="Password" error={error}>
        <Input
          value={password}
          onChange={setPassword}
          secure
          autoCapitalize="none"
          error={!!error}
          onSubmit={() => void submit()}
          testID="login-password"
        />
      </Field>
      <Pressable
        onPress={() => router.push('/(auth)/forgot')}
        style={{ alignSelf: 'center', padding: 8 }}
      >
        <T weight="600" tone="c1">
          Forgot password?
        </T>
      </Pressable>
    </AuthPage>
  );
}

export function ForgotScreen() {
  return (
    <AuthPage
      title="Forgot your password?"
      sub="For your security, passwords are reset by your school."
    >
      <Card pad>
        <T weight="600" style={{ marginBottom: 6 }}>
          What to do
        </T>
        <T tone="mut">1. Contact your school office (Admin) or the Principal.</T>
        <T tone="mut">2. They issue a new temporary password from the staff or student record.</T>
        <T tone="mut">3. Sign in with it and choose your own password.</T>
      </Card>
      <Banner
        tone="info"
        text="Admins and Vice Principals get their new password from the Principal. Self-service reset by SMS or email comes later."
      />
    </AuthPage>
  );
}

// First sign-in: replace the temporary password ---------------------------------------------------

export function ChangePasswordScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const username = useSession((s) => s.me?.username);
  const submit = async () => {
    if (next.length < 10) return setError('Use at least 10 characters.');
    if (next !== again) return setError('The two new passwords do not match.');
    if (next === current) return setError('Choose a password different from the temporary one.');
    setBusy(true);
    setError(null);
    try {
      await authApi.changePassword(current, next);
      toast('Password changed');
      await useSession.getState().refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthPage
      back={false}
      title="Set your own password"
      sub="You signed in with a temporary password. Choose a new one to continue."
      footer={
        <View style={{ gap: 8 }}>
          <Button
            label="Save and continue"
            onPress={() => void submit()}
            loading={busy}
            testID="cp-submit"
          />
          <Button label="Sign out" variant="ghost" onPress={() => void signOut()} />
        </View>
      }
    >
      {username ? (
        <Card pad>
          <T size={12.5} tone="mut">
            Your username
          </T>
          <Code>{username}</Code>
        </Card>
      ) : null}
      <Field label="Temporary password">
        <Input
          value={current}
          onChange={setCurrent}
          secure
          autoCapitalize="none"
          testID="cp-current"
        />
      </Field>
      <Field
        label="New password"
        hint="At least 10 characters. A short sentence is easy to remember."
      >
        <Input value={next} onChange={setNext} secure autoCapitalize="none" testID="cp-new" />
      </Field>
      <Field label="New password again" error={error}>
        <Input
          value={again}
          onChange={setAgain}
          secure
          autoCapitalize="none"
          error={!!error}
          onSubmit={() => void submit()}
          testID="cp-again"
        />
      </Field>
    </AuthPage>
  );
}

// Principal registration --------------------------------------------------------------------------

export function RegisterScreen() {
  const router = useRouter();
  const { previous } = useLocalSearchParams<{ previous?: string }>();
  const meName = useSession((s) => s.me?.fullName ?? '');
  const [step, setStep] = useState(1);
  const [name, setName] = useState(meName);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<DirectorySchool | null>(null);
  const [notListed, setNotListed] = useState(false);
  const [school, setSchool] = useState({ name: '', address: '', pin: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const search = useQuery({
    queryKey: ['directory', q],
    queryFn: async () => (await authApi.searchSchools(q.trim())).items,
    enabled: q.trim().length >= 2,
  });

  const next = async () => {
    setError(null);
    if (step === 1) {
      if (name.trim().length < 2) return setError('Enter your full name.');
      return setStep(2);
    }
    if (step === 2) {
      if (notListed) {
        if (school.name.trim().length < 2) return setError('Enter the school name.');
        if (school.address.trim().length < 5) return setError('Enter the school address.');
        if (!/^[1-9]\d{5}$/.test(school.pin)) return setError('Enter the 6-digit PIN code.');
      } else if (!picked) {
        return setError('Pick your school, or choose “My school is not listed”.');
      }
      return setStep(3);
    }
    setBusy(true);
    try {
      await authApi.submitVerification({
        principalName: name.trim(),
        ...(notListed
          ? {
              proposedName: school.name.trim(),
              proposedAddress: school.address.trim(),
              proposedPinCode: school.pin,
            }
          : { schoolId: picked!.id }),
        ...(previous ? { previousRequestId: previous } : {}),
      });
      router.replace('/(auth)/pending');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const labels = ['Your details', 'Your school', 'Review'];
  return (
    <AuthPage
      back={step === 1}
      title={step === 1 ? 'Your details' : step === 2 ? 'Select your school' : 'Review and submit'}
      sub={
        step === 1
          ? 'Tell us who you are. Our team verifies every principal before the school opens.'
          : step === 2
            ? 'Search by school name or PIN code.'
            : 'We verify these details, usually within one working day.'
      }
      step={{ n: step, of: 3, label: labels[step - 1]! }}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {step > 1 ? (
            <Button
              label="Back"
              variant="outline"
              onPress={() => setStep(step - 1)}
              style={{ flex: 1 }}
            />
          ) : null}
          <Button
            label={step === 3 ? 'Submit for verification' : 'Continue'}
            onPress={() => void next()}
            loading={busy}
            style={{ flex: 2 }}
            testID="reg-next"
          />
        </View>
      }
    >
      {step === 1 ? (
        <Field label="Full name" required error={error}>
          <Input
            value={name}
            onChange={setName}
            placeholder="e.g. Dr. Sunita Mahajan"
            autoCapitalize="words"
            error={!!error}
          />
        </Field>
      ) : null}

      {step === 2 && !notListed ? (
        <>
          <SearchBar
            value={q}
            onChange={(v) => {
              setQ(v);
              setPicked(null);
            }}
            placeholder="School name or PIN code"
          />
          {q.trim().length < 2 ? (
            <T tone="mut">Type at least 2 letters.</T>
          ) : search.isLoading ? (
            <Loading />
          ) : null}
          {search.data?.length ? (
            <Card>
              {search.data.map((s, i) => (
                <Row
                  key={s.id}
                  icon={picked?.id === s.id ? 'ok' : 'school'}
                  iconAccent={picked?.id === s.id ? 'ok' : 'c1'}
                  title={s.name}
                  desc={[s.code.toUpperCase(), s.city, s.pinCode].filter(Boolean).join(' · ')}
                  last={i === search.data.length - 1}
                  chevron={false}
                  onPress={() => setPicked(s)}
                />
              ))}
            </Card>
          ) : q.trim().length >= 2 && !search.isLoading ? (
            <T tone="mut" style={{ marginBottom: 12 }}>
              No school found.
            </T>
          ) : null}
          {error ? <T tone="bad">{error}</T> : null}
          <Button
            label="My school is not listed"
            variant="ghost"
            onPress={() => setNotListed(true)}
          />
        </>
      ) : null}

      {step === 2 && notListed ? (
        <>
          <Field label="School name" required>
            <Input
              value={school.name}
              onChange={(v) => setSchool({ ...school, name: v })}
              autoCapitalize="words"
            />
          </Field>
          <Field label="Address" required>
            <Input
              value={school.address}
              onChange={(v) => setSchool({ ...school, address: v })}
              multiline
            />
          </Field>
          <Field label="PIN code" required error={error}>
            <Input
              value={school.pin}
              onChange={(v) => setSchool({ ...school, pin: v.replace(/\D/g, '').slice(0, 6) })}
              keyboard="number-pad"
            />
          </Field>
          <Button
            label="Search the list instead"
            variant="ghost"
            onPress={() => setNotListed(false)}
          />
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Card pad>
            <T size={12.5} tone="mut">
              Principal
            </T>
            <T weight="600" style={{ marginBottom: 10 }}>
              {name}
            </T>
            <T size={12.5} tone="mut">
              School
            </T>
            <T weight="600">{notListed ? school.name : picked?.name}</T>
            <T tone="mut">
              {notListed
                ? `${school.address}, ${school.pin}`
                : [picked?.city, picked?.pinCode].filter(Boolean).join(', ')}
            </T>
          </Card>
          {error ? <T tone="bad">{error}</T> : null}
        </>
      ) : null}
    </AuthPage>
  );
}

export function PendingScreen() {
  const router = useRouter();
  const requests = useQuery({
    queryKey: ['my-verification'],
    queryFn: async () => (await authApi.myVerificationRequests()).items,
    refetchInterval: 30_000,
  });
  const latest: VerificationRequest | undefined = requests.data?.[0];

  useEffect(() => {
    if (requests.data && !latest) router.replace('/(auth)/register');
    if (latest?.status === 'approved') void useSession.getState().refresh();
  }, [requests.data, latest, router]);

  if (requests.isLoading) {
    return (
      <AuthPage back={false} title="Checking your registration">
        <Loading />
      </AuthPage>
    );
  }
  const schoolName = latest?.school?.name ?? latest?.proposedName ?? 'your school';
  return (
    <AuthPage
      back={false}
      title={
        latest?.status === 'rejected'
          ? 'Registration not approved'
          : latest?.status === 'approved'
            ? 'Your school is verified!'
            : 'Verification pending'
      }
      sub={
        latest?.status === 'rejected'
          ? 'Our team could not verify the details. You can correct them and submit again.'
          : latest?.status === 'approved'
            ? 'Opening your school…'
            : 'Our team is checking your details. This page updates on its own.'
      }
      footer={
        <View style={{ gap: 8 }}>
          {latest?.status === 'rejected' ? (
            <Button
              label="Correct and submit again"
              onPress={() =>
                router.replace({ pathname: '/(auth)/register', params: { previous: latest.id } })
              }
            />
          ) : (
            <Button
              label="Check again"
              variant="outline"
              onPress={() => void requests.refetch()}
              loading={requests.isFetching}
            />
          )}
          <Button label="Sign out" variant="ghost" onPress={() => void signOut()} />
        </View>
      }
    >
      {requests.error ? <Banner tone="bad" text={errorMessage(requests.error)} /> : null}
      {latest ? (
        <Card
          pad
          accent={
            latest.status === 'rejected' ? 'bad' : latest.status === 'approved' ? 'ok' : 'warn'
          }
        >
          <T size={12.5} tone="mut">
            School
          </T>
          <T weight="600" style={{ marginBottom: 8 }}>
            {schoolName}
          </T>
          <T size={12.5} tone="mut">
            Submitted
          </T>
          <T weight="600" style={{ marginBottom: latest.decisionReason ? 8 : 0 }}>
            {new Date(latest.submittedAt).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </T>
          {latest.decisionReason ? (
            <>
              <T size={12.5} tone="mut">
                Reason
              </T>
              <T weight="600">{latest.decisionReason}</T>
            </>
          ) : null}
        </Card>
      ) : null}
      {latest?.status === 'pending' ? (
        <Banner
          tone="info"
          text="You can close the app. Sign in again with your mobile number later to check."
        />
      ) : null}
    </AuthPage>
  );
}
