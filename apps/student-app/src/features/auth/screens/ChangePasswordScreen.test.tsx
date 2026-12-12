/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { studentApi } from '@/api/studentApi';
import { i18n } from '@/i18n';
import { usePendingSignIn } from '../signIn';
import { ChangePasswordScreen } from './ChangePasswordScreen';

const renderScreen = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider initialMode="light">
        <ChangePasswordScreen />
      </ThemeProvider>
    </I18nextProvider>,
  );

const pendingUntil = (expiresAt: string | null) =>
  usePendingSignIn.getState().set({
    result: {
      accessToken: 'access',
      accessTokenExpiresIn: 900,
      refreshToken: 'session-id.secret',
      refreshTokenExpiresAt: '2099-01-01T00:00:00.000Z',
      user: { id: 'user-1', fullName: 'Aarav Sharma' },
      mustChangePassword: true,
    },
    currentPassword: 'temp12',
    expiresAt,
  });

afterEach(() => usePendingSignIn.getState().set(null));

describe('Set a new password', () => {
  it('has one back arrow, and it returns to sign-in', async () => {
    const router = jest
      .requireMock<{ useRouter: () => { replace: jest.Mock } }>('expo-router')
      .useRouter();
    router.replace.mockClear();
    await renderScreen();
    expect(screen.getAllByTestId('auth-back')).toHaveLength(1);
    fireEvent.press(screen.getByTestId('auth-back'));
    expect(router.replace).toHaveBeenCalledWith('/(auth)/login');
  });

  it('offers "Skip for now" with the expiry date while the temporary password works', async () => {
    pendingUntil('2099-01-19T06:00:00.000Z');
    await renderScreen();
    expect(screen.getByTestId('skip-note').props.children).toContain('2099');
    await fireEvent.press(screen.getByText('Skip for now'));
    expect(studentApi.skipPasswordChange).toHaveBeenCalledWith({
      headers: { Authorization: 'Bearer access' },
    });
  });

  it('no skip without an expiry date, or once it has passed', async () => {
    pendingUntil(null);
    const first = await renderScreen();
    expect(screen.queryByTestId('skip-password')).toBeNull();
    first.unmount();
    pendingUntil('2020-01-01T00:00:00.000Z');
    await renderScreen();
    expect(screen.queryByTestId('skip-password')).toBeNull();
  });
});
