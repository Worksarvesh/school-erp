/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { settle, withQueries } from '@/test-utils';
import { HomeScreen } from './HomeScreen';

// The real app (EXPO_PUBLIC_API_URL set): no empty Events placeholder under School Notices.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

it('leaves the empty Events card out in live mode', async () => {
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <HomeScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
  expect(screen.getByTestId('school-notices')).toBeTruthy();
  expect(screen.queryByTestId('events')).toBeNull();
});
