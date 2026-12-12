/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { MessagesScreen } from '@/features/messages/screens/MessagesScreen';
import { settle, withQueries } from '@/test-utils';
import { FeesScreen } from './FeesScreen';

// Live app (AUDIT.md findings 2 and 3): no invented amounts, payments or group chats.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

const show = async (ui: ReactElement) => {
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">{ui}</ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
};

it('Fees shows the school-office state and no amounts', async () => {
  await show(<FeesScreen />);
  expect(screen.getByTestId('fees-live-empty')).toBeTruthy();
  expect(screen.getByText('Please contact your school office.')).toBeTruthy();
  expect(screen.queryByTestId('fees-balance')).toBeNull();
  expect(screen.queryByText(/₹/)).toBeNull();
});

it('Community shows the honest groups state and no sample chats', async () => {
  await show(<MessagesScreen />);
  expect(screen.getByText("Your school's groups will appear here")).toBeTruthy();
  expect(screen.queryAllByTestId(/^chat-/)).toHaveLength(0);
});
