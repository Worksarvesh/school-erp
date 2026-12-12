/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { studentApi } from '@/api/studentApi';
import { i18n } from '@/i18n';
import { mockStudentCard } from '@/mock/account';
import { settle, withQueries } from '@/test-utils';
import { NotificationCenterScreen } from './NotificationCenterScreen';

// AUDIT.md finding 15: the bell opens the student's own notifications from the API.
jest.mock('@/core/api/live', () => ({ ...jest.requireActual('@/core/api/live'), isLive: true }));

it('lists API notifications, opens Home Work and marks the row read on the server', async () => {
  jest.mocked(studentApi.notifications).mockResolvedValueOnce({
    unread: 1,
    items: [
      {
        id: 'n1',
        kind: 'homework.assigned',
        title: 'New assignment',
        body: 'Maths: Fractions',
        readAt: null,
        createdAt: new Date().toISOString(),
      },
    ],
  });
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <NotificationCenterScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
  expect(studentApi.notifications).toHaveBeenCalledWith(mockStudentCard.school.id);
  expect(screen.getByText('New assignment')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('notification-n1'));
  await settle();
  expect(studentApi.markNotificationRead).toHaveBeenCalledWith(mockStudentCard.school.id, 'n1');
  expect(useRouter().push).toHaveBeenCalledWith('/homework');
});
