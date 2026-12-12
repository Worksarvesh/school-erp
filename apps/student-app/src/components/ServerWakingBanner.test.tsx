/// <reference types="jest" />
import { act, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { useServerWaking } from '@school-erp/mobile-core';
import { i18n } from '@/i18n';
import { ServerWakingBanner } from './ServerWakingBanner';

it('shows the connecting note only while a request waits for the server', async () => {
  await render(
    <I18nextProvider i18n={i18n}>
      <ServerWakingBanner />
    </I18nextProvider>,
  );
  expect(screen.queryByTestId('server-waking')).toBeNull();
  await act(async () => useServerWaking.setState({ count: 1 }));
  expect(screen.getByText('Connecting to your school… this can take a minute')).toBeTruthy();
  await act(async () => useServerWaking.setState({ count: 0 }));
  expect(screen.queryByTestId('server-waking')).toBeNull();
});
