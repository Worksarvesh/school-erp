/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { studentApi } from '@/api/studentApi';
import { i18n } from '@/i18n';
import { settle, withQueries } from '@/test-utils';
import { HomeScreen } from './HomeScreen';

// The real app (EXPO_PUBLIC_API_URL set): no empty Events placeholder under School Notices.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

const renderHome = () =>
  render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <HomeScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );

it('leaves the empty Events card out in live mode', async () => {
  await renderHome();
  await settle();
  expect(screen.getByTestId('school-notices')).toBeTruthy();
  expect(screen.queryByTestId('events')).toBeNull();
});

it('reminds a student who skipped the password change, until dismissed', async () => {
  jest.mocked(studentApi.me).mockResolvedValue({
    id: 'user-1',
    fullName: 'Aarav Sharma',
    preferredLanguage: 'en',
    mustChangePassword: true,
    temporaryPasswordExpiresAt: '2099-01-19T06:00:00.000Z',
    schools: [{ schoolId: 'school-1', roles: ['student'] }],
  });
  await renderHome();
  await settle();
  expect(screen.getByText('You are still using a temporary password.')).toBeTruthy();
  expect(screen.getByText(/before .*2099, or ask your school Admin to reset it\./)).toBeTruthy();
  await fireEvent.press(screen.getByTestId('temp-password-dismiss'));
  expect(screen.queryByTestId('temp-password-note')).toBeNull();
  jest.mocked(studentApi.me).mockReset();
});

it('no reminder once the student has their own password', async () => {
  jest.mocked(studentApi.me).mockResolvedValue({
    id: 'user-1',
    fullName: 'Aarav Sharma',
    preferredLanguage: 'en',
    mustChangePassword: false,
    temporaryPasswordExpiresAt: null,
    schools: [{ schoolId: 'school-1', roles: ['student'] }],
  });
  await renderHome();
  await settle();
  expect(screen.queryByTestId('temp-password-note')).toBeNull();
  jest.mocked(studentApi.me).mockReset();
});
