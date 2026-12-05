import type { ApprovalType, Role } from '../generated/prisma/enums.js';
import type { PermissionKey } from '../tenancy/permissions.js';

/**
 * Who decides a request (product owner, 2026-12-04): the same rule for every approval type.
 *
 * | Requester                                   | Approvers                   |
 * | ------------------------------------------- | --------------------------- |
 * | Admin, teaching, non-teaching (other staff) | Vice Principal or Principal |
 * | Vice Principal                              | Principal only              |
 * | Principal                                   | none: applied directly      |
 *
 * The first decision wins. Nobody decides their own request. To route a type to other approvers
 * later, make `approversFor` take the type too; no column is needed for that today.
 */
export const APPROVERS: readonly Role[] = ['vice_principal', 'principal'];

/** The roles that may decide a request from `requesterRole`; empty means it applies directly. */
export function approversFor(requesterRole: Role): readonly Role[] {
  if (requesterRole === 'principal') {
    return [];
  }
  if (requesterRole === 'vice_principal') {
    return ['principal'];
  }
  return APPROVERS;
}

/** True when a member with `deciderRole` may decide a request from `requesterRole`. */
export function canDecide(deciderRole: Role, requesterRole: Role): boolean {
  return approversFor(requesterRole).includes(deciderRole);
}

/** Roles whose requests the given approver role may decide (for the approver's list). */
export function requesterRolesFor(deciderRole: Role): Role[] {
  return REQUESTER_ROLES.filter((r) => canDecide(deciderRole, r));
}

const REQUESTER_ROLES: Role[] = [
  'principal',
  'vice_principal',
  'school_admin',
  'teacher',
  'non_teaching_staff',
  'office_clerk',
  'accountant',
  'other_staff',
];

/**
 * A member may hold several roles in one school. Requests and decisions use the most senior one.
 * Students and parents never send or decide requests.
 */
const SENIORITY: Role[] = [
  'principal',
  'vice_principal',
  'school_admin',
  'teacher',
  'non_teaching_staff',
  'office_clerk',
  'accountant',
  'other_staff',
];

export function seniorRole<T extends { role: Role }>(memberships: T[]): T | undefined {
  return [...memberships]
    .filter((m) => SENIORITY.includes(m.role))
    .sort((a, b) => SENIORITY.indexOf(a.role) - SENIORITY.indexOf(b.role))[0];
}

/** Extra permission the requester needs for a type, on top of approvals.request. */
export const TYPE_PERMISSION: Partial<Record<ApprovalType, PermissionKey>> = {
  student_admission: 'students.manage',
  teacher_addition: 'staff.manage',
  non_teaching_staff_addition: 'staff.manage',
  teacher_assignment_change: 'staff.manage',
  setup_change: 'academics.manage',
  academic_year: 'academics.manage',
  timetable: 'academics.manage',
  timetable_publication: 'academics.manage',
};

/** Display name of a role in messages, e.g. "Vice Principal". */
export const ROLE_LABEL: Record<Role, string> = {
  principal: 'Principal',
  school_admin: 'Admin',
  vice_principal: 'Vice Principal',
  teacher: 'Teaching staff',
  non_teaching_staff: 'Non-teaching staff',
  office_clerk: 'Office clerk',
  accountant: 'Accountant',
  student: 'Student',
  parent: 'Parent',
  other_staff: 'Staff',
};
