/// <reference types="jest" />
import { ApiError } from '@school-erp/api-client';
import { useAuthStore } from '@school-erp/mobile-core';
import { errorCode, studentApi, toSession } from '@/api/studentApi';
import type { SignInResult } from '@/api/types';
import { useLanguage } from '@/i18n';
import { signInError } from './screens/StudentLoginScreen';
import {
  completePasswordChange,
  finishSignIn,
  skipPasswordChange,
  usePendingSignIn,
} from './signIn';
import { newPasswordSchema, studentLoginSchema } from './validation';

const result = (mustChangePassword: boolean): SignInResult => ({
  accessToken: 'access',
  accessTokenExpiresIn: 900,
  refreshToken: 'session-id.secret',
  refreshTokenExpiresAt: '2027-01-01T00:00:00.000Z',
  user: { id: 'user-1', fullName: 'Aarav Sharma' },
  mustChangePassword,
});
const me = (role: string) => ({
  id: 'user-1',
  fullName: 'Aarav Sharma',
  preferredLanguage: 'en',
  mustChangePassword: false,
  temporaryPasswordExpiresAt: null,
  schools: [{ schoolId: 'school-1', roles: [role] }],
});
const auth = { headers: { Authorization: 'Bearer access' } };
const setSession = () => jest.mocked(useAuthStore.getState().setSession);

beforeEach(() => {
  setSession().mockClear();
  jest.mocked(studentApi.changePassword).mockClear();
  jest.mocked(studentApi.savePreferredLanguage).mockClear();
  jest.mocked(studentApi.endSession).mockClear();
  jest.mocked(studentApi.me).mockResolvedValue(me('student'));
  usePendingSignIn.getState().set(null);
});

describe('finishSignIn', () => {
  it('stores the session at once for a normal password', async () => {
    await expect(finishSignIn(result(false), 'pw')).resolves.toBe('signed-in');
    expect(setSession()).toHaveBeenCalledWith(toSession(result(false)));
    expect(usePendingSignIn.getState().pending).toBeNull();
  });

  it('a temporary password: nothing stored until a new password is set', async () => {
    await expect(finishSignIn(result(true), 'temp12')).resolves.toBe('change-password');
    expect(setSession()).not.toHaveBeenCalled();

    await completePasswordChange('NewPass#2026');
    expect(studentApi.changePassword).toHaveBeenCalledWith('temp12', 'NewPass#2026', auth);
    expect(setSession()).toHaveBeenCalledWith(toSession(result(true)));
    expect(usePendingSignIn.getState().pending).toBeNull();
  });

  it('"Skip for now" keeps the temporary password and stores the session', async () => {
    const until = '2099-01-01T00:00:00.000Z';
    jest.mocked(studentApi.me).mockResolvedValue({
      ...me('student'),
      mustChangePassword: true,
      temporaryPasswordExpiresAt: until,
    });
    await finishSignIn(result(true), 'temp12');
    expect(usePendingSignIn.getState().pending?.expiresAt).toBe(until);
    expect(setSession()).not.toHaveBeenCalled();

    await skipPasswordChange();
    expect(studentApi.skipPasswordChange).toHaveBeenCalledWith(auth);
    expect(studentApi.changePassword).not.toHaveBeenCalled();
    expect(setSession()).toHaveBeenCalledWith(toSession(result(true)));
    expect(usePendingSignIn.getState().pending).toBeNull();
  });

  it('a refused skip (expired) keeps the user signed out', async () => {
    await finishSignIn(result(true), 'temp12');
    jest.mocked(studentApi.skipPasswordChange).mockRejectedValueOnce(new Error('403'));
    await expect(skipPasswordChange()).rejects.toThrow();
    expect(setSession()).not.toHaveBeenCalled();
  });

  it('a failed password change keeps the user signed out', async () => {
    await finishSignIn(result(true), 'temp12');
    jest.mocked(studentApi.changePassword).mockRejectedValueOnce(new Error('400'));
    await expect(completePasswordChange('NewPass#2026')).rejects.toThrow();
    expect(setSession()).not.toHaveBeenCalled();
  });

  it('saves the language picked on the sign-in screen to the account', async () => {
    await useLanguage.getState().setLanguage('mr'); // signed out: remembered as a sign-in pick
    await finishSignIn(result(false), 'pw');
    expect(studentApi.savePreferredLanguage).toHaveBeenCalledWith('mr', auth);
    expect(setSession()).toHaveBeenCalledWith(toSession(result(false)));
    await useLanguage.getState().setLanguage('en');
  });
});

describe('a staff account on the Student App', () => {
  it('is refused: the server session ends first and nothing is stored', async () => {
    jest.mocked(studentApi.me).mockResolvedValue(me('teacher'));
    let ended = false;
    jest.mocked(studentApi.endSession).mockImplementation(async () => {
      ended = true;
    });
    const refused = finishSignIn(result(true), 'temp12').catch((e: unknown) => {
      expect(ended).toBe(true); // ended before the caller shows the message
      return e;
    });
    expect(signInError(errorCode(await refused))).toBe('login.notStudent');
    expect(studentApi.endSession).toHaveBeenCalledWith(auth);
    expect(setSession()).not.toHaveBeenCalled();
    expect(usePendingSignIn.getState().pending).toBeNull();
    expect(studentApi.savePreferredLanguage).not.toHaveBeenCalled();
  });
});

describe('error texts', () => {
  const api = (status: number, code: string) => new ApiError(status, { code, message: code });

  it('sign-in: one text for wrong username or password, others for limits and network', () => {
    expect(signInError(errorCode(api(401, 'invalid_credentials')))).toBe('login.invalid');
    expect(signInError(errorCode(api(429, 'too_many_requests')))).toBe('login.tooMany');
    expect(signInError(errorCode(api(503, 'unavailable')))).toBe('login.network');
    expect(signInError(errorCode(new Error('offline')))).toBe('login.network');
  });
});

describe('passwords', () => {
  it('signs in with a short temporary password', () => {
    expect(
      studentLoginSchema.safeParse({ username: 'sch0001s0001', password: 'ab12cd' }).success,
    ).toBe(true);
  });

  it('a new password needs 10+ characters, a number and a special character, typed twice', () => {
    const ok = { password: 'NewPass#2026', confirm: 'NewPass#2026' };
    expect(newPasswordSchema.safeParse(ok).success).toBe(true);
    expect(newPasswordSchema.safeParse({ ...ok, confirm: 'NewPass#2027' }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: 'Short#1', confirm: 'Short#1' }).success).toBe(
      false,
    );
    expect(
      newPasswordSchema.safeParse({ password: 'NoNumbers#ok', confirm: 'NoNumbers#ok' }).success,
    ).toBe(false);
  });
});
