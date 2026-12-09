/**
 * Permission keys the API checks. Rows in `permissions` / `role_permissions` grant them to roles,
 * and open `user_permission_grants` rows give grantable keys to individual staff members; guards
 * only ever check these keys, never role names.
 */
export const PERMISSIONS = [
  'school.read',
  'members.read',
  'academics.read',
  'academics.manage',
  'staff.read',
  'staff.manage',
  'staff.leadership.manage',
  'students.read',
  'students.manage',
  'credentials.reset',
  'approvals.request',
  'approvals.decide',
  'permissions.grant',
  'inventory.manage',
  'attendance.read',
  'attendance.mark',
  'attendance.manage',
  'notices.read',
  'notices.publish',
  'calendar.read',
  'calendar.manage',
  'homework.read',
  'homework.manage',
  'homework.own',
  'exams.manage',
  'marks.read',
  'marks.enter',
  'marks.correct',
  'timetable.read',
  'timetable.manage',
  'leave.apply',
  'leave.decide',
  'substitutions.manage',
  'notifications.read',
  'syllabus.view_own',
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];
