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
  'academics.request_change',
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
  'syllabus.view_own',
  'syllabus.edit',
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];
