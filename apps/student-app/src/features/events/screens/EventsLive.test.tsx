/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { studentApi } from '@/api/studentApi';
import { i18n } from '@/i18n';
import { settle, withQueries } from '@/test-utils';
import { EventsScreen } from './EventsScreen';

// AUDIT.md finding 14: the live app shows the school's own events, never the sample ones.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

const ymd = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const entry = (id: string, name: string, kind: string, audience: string, days: number) => ({
  id,
  name,
  kind,
  audience,
  startsOn: ymd(days),
  endsOn: ymd(days),
  description: null,
});

it("lists the school's student events only, with no sample events", async () => {
  jest
    .mocked(studentApi.calendar)
    .mockResolvedValueOnce([
      entry('e1', 'Science Fair', 'event', 'whole_school', 5),
      entry('e2', 'Staff Training', 'event', 'staff', 6),
      entry('e3', 'Diwali', 'public_holiday', 'whole_school', 7),
      entry('e4', 'Sports Meet', 'event', 'students', -10),
    ] as never);
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <EventsScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
  expect(screen.getByTestId('event-e1')).toBeTruthy();
  expect(screen.getByTestId('event-e4')).toBeTruthy(); // past
  expect(screen.queryByText('Staff Training')).toBeNull();
  expect(screen.queryByText('Diwali')).toBeNull();
  expect(screen.queryByText('Science Exhibition')).toBeNull();
});
