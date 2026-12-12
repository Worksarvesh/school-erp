import { isLive } from '@/core/api/live';

/**
 * THE switch for screens that are not on the real API yet (S1).
 *
 * On the API: student sign-in, the forced password change, Home's header (school, name, class),
 * Profile (the school record; the fields a student types are kept on the device only), the profile
 * completion prompt's school details, Syllabus, Assignments, and (2026-12-15) Notices, Home Work,
 * Attendance, Time Table and exam Results (published only; the exam timetable and unit tests are
 * empty until exams have dates). Notifications are on the API since 2026-12-12 (AUDIT.md
 * finding 15). Still mock (src/mock, src/core/mocks): the Academic tab's cards and Home's unread
 * badge.
 *
 * true: those screens show their mock data, as before. false: their routes show "Coming soon"
 * instead, for a build that must not show invented data. The README lists the same screens.
 * Since 2026-12-09 (pilot): mock data only in sample mode; the real app (EXPO_PUBLIC_API_URL) never
 * shows it.
 */
export const USE_MOCK_DATA_FOR_UNWIRED_SCREENS = !isLive;

/** Top-level routes of the screens above. */
const MOCK_ROUTES: string[] = [];

/** True for a route whose screen shows mock data. */
export function isMockRoute(firstSegment: string | undefined): boolean {
  return firstSegment !== undefined && MOCK_ROUTES.includes(firstSegment);
}
