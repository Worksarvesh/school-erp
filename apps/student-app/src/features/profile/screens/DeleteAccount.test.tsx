/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { studentApi } from '@/api/studentApi';
import { i18n } from '@/i18n';
import { settle, withQueries } from '@/test-utils';
import { DeleteAccountScreen } from './DeleteAccountScreen';

// AUDIT.md finding 8: Profile → Delete account files the request in the app.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

const show = async () => {
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <DeleteAccountScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
};

it('sends the request only after the user confirms; on failure it can be sent again', async () => {
  const send = jest.mocked(studentApi.requestDeletion);
  send.mockClear();
  send.mockRejectedValueOnce(new Error('offline'));
  await show();
  expect(send).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByTestId('deletion-confirm'));
  await settle();
  expect(screen.getByTestId('deletion-failed')).toBeTruthy();

  await fireEvent.press(screen.getByTestId('deletion-confirm'));
  await settle();
  expect(send).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Request received')).toBeTruthy();
  expect(screen.getByText(/within 30 days/)).toBeTruthy();
});
