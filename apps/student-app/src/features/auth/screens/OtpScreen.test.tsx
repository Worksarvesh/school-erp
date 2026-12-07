/// <reference types="jest" />
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import type { Language } from '@school-erp/i18n';
import { OTP_RESEND_COOLDOWN_SECONDS } from '@school-erp/shared-types';
import { i18n, useLanguage } from '@/i18n';
import { OtpScreen } from './OtpScreen';

/** "Resend code in 0:40" in the language, from the catalog. */
const waitText = (time: string) => i18n.t('auth:otp.resendIn', { time });

describe.each<Language>(['en', 'hi', 'mr'])('OTP resend timer in %s', (lang) => {
  beforeAll(async () => {
    await act(() => useLanguage.getState().setLanguage(lang));
  });
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const advance = async (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }
  };
  const resend = () => screen.getByTestId('resend-otp');
  const disabled = () => resend().props.accessibilityState?.disabled === true;

  it('starts at 0:40 and enables Resend only at 0:00, then restarts at 0:40', async () => {
    expect(OTP_RESEND_COOLDOWN_SECONDS).toBe(40);
    await render(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <OtpScreen />
        </ThemeProvider>
      </I18nextProvider>,
    );
    expect(screen.getByText(waitText('0:40'))).toBeTruthy();
    expect(disabled()).toBe(true);

    await advance(39);
    expect(screen.getByText(waitText('0:01'))).toBeTruthy();
    expect(disabled()).toBe(true);

    await advance(1);
    expect(screen.getByText(i18n.t('auth:otp.resend'))).toBeTruthy();
    expect(disabled()).toBe(false);

    await fireEvent.press(resend());
    expect(screen.getByText(waitText('0:40'))).toBeTruthy();
    expect(disabled()).toBe(true);
  });
});
