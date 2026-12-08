/**
 * THE switch for screens that are not on the real API yet (S1).
 *
 * On the API: student sign-in, the forced password change, Home's header (school, name, class),
 * Profile (the school record; the fields a student types are kept on the device only), the profile
 * completion prompt's school details, and Syllabus. Everything else still shows mock data
 * (src/mock, src/core/mocks): Time Table, Homework, Attendance, Exams and Results, Notices,
 * Notifications, and Home's unread badge and School Notices card.
 *
 * true: those screens show their mock data, as before. false: their routes show "Coming soon"
 * instead, for a build that must not show invented data. The README lists the same screens.
 */
export const USE_MOCK_DATA_FOR_UNWIRED_SCREENS = true;

/** Top-level routes of the screens above. */
const MOCK_ROUTES = [
  'timetable',
  'attendance',
  'homework',
  'examinations',
  'notices',
  'notifications',
];

/** True for a route whose screen shows mock data. */
export function isMockRoute(firstSegment: string | undefined): boolean {
  return firstSegment !== undefined && MOCK_ROUTES.includes(firstSegment);
}
