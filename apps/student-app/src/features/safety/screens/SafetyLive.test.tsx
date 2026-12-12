/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { useSession } from '@/state/session';
import { settle, withQueries } from '@/test-utils';
import { SafetyScreen } from './SafetyScreen';

// Live app: Quick dial lists only the guardian, the saved emergency contact and the school office.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

const renderSafety = async () => {
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <SafetyScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
};

it('shows only real contacts, with no call button for a missing one', async () => {
  useSession.setState({ optionalProfile: {} });
  await renderSafety();
  expect(screen.getByText('Rakesh Sharma')).toBeTruthy();
  expect(screen.getByTestId('call-guardian')).toBeTruthy();
  expect(screen.getByText('Sunrise Public School')).toBeTruthy();
  expect(screen.getByTestId('call-school')).toBeTruthy();
  expect(screen.getByText('Not added yet')).toBeTruthy();
  expect(screen.queryByTestId('call-emergency-contact')).toBeNull();
  for (const sample of ['Sarah Miller', 'Elena Rodriguez', 'Shelesh Sharma']) {
    expect(screen.queryByText(sample, { exact: false })).toBeNull();
  }
});

it("adds a call button for the student's saved emergency contact", async () => {
  useSession.setState({
    optionalProfile: { emergencyContactName: 'Aunt Meera', emergencyContactPhone: '9876500000' },
  });
  await renderSafety();
  expect(screen.getByText('Aunt Meera')).toBeTruthy();
  expect(screen.getByTestId('call-emergency-contact')).toBeTruthy();
});
