/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { settle } from '@/test-utils';
import { StudentData } from '@/core/api/student-data';
import { AttendanceSummary } from './AttendanceSummary';

// The real app: the ring shows the student's own days, never the sample numbers.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

it('shows today from the student’s own attendance in live mode', async () => {
  const present = (d: Date) =>
    d.toDateString() === new Date().toDateString() ? ('present' as const) : null;
  const spy = jest.spyOn(StudentData, 'dayStatus').mockResolvedValue(present);
  await render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider initialMode="light">
        <AttendanceSummary showRemark />
      </ThemeProvider>
    </I18nextProvider>,
  );
  await settle();
  expect(spy).toHaveBeenCalled();
  expect(screen.getByText('100%')).toBeTruthy();
});
