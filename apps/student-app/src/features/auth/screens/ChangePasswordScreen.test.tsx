/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { ChangePasswordScreen } from './ChangePasswordScreen';

describe('Set a new password', () => {
  it('has one back arrow, and it returns to sign-in', async () => {
    const router = jest
      .requireMock<{ useRouter: () => { replace: jest.Mock } }>('expo-router')
      .useRouter();
    router.replace.mockClear();
    await render(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <ChangePasswordScreen />
        </ThemeProvider>
      </I18nextProvider>,
    );
    expect(screen.getAllByTestId('auth-back')).toHaveLength(1);
    fireEvent.press(screen.getByTestId('auth-back'));
    expect(router.replace).toHaveBeenCalledWith('/(auth)/login');
  });
});
