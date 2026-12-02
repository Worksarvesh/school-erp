import type { StaffRole } from '@/state/session';

/**
 * INTERIM keys for modules whose API is not built yet (they run on the on-device data service).
 * The API grants none of these today; each role gets the defaults below until the module's slice
 * adds the real key, its migration and its role grants. Then delete the key here: the API's
 * answer in /v1/me becomes the only source. This is the ONE place that maps roles to keys.
 */
const INTERIM: Record<StaffRole, string[]> = {
  principal: [
    'approvals.read',
    'approvals.decide',
    'notices.read',
    'notices.publish',
    'attendance.read',
    'performance.read',
    'calendar.read',
    'leave.read',
    'branding.manage',
    'messages.send',
    'timetable.read',
    'exams.read',
  ],
  vice_principal: [
    'approvals.read',
    'approvals.decide',
    'notices.read',
    'notices.publish',
    'attendance.read',
    'performance.read',
    'calendar.read',
    'leave.read',
    'substitutions.manage',
    'exams.manage',
    'timetable.read',
    'staff.coordinate',
    'messages.send',
  ],
  school_admin: [
    'approvals.request',
    'notices.read',
    'notices.publish',
    'attendance.read',
    'attendance.correct',
    'calendar.read',
    'calendar.manage',
    'timetable.read',
    'timetable.manage',
    'substitutions.manage',
    'exams.manage',
    'results.manage',
    'syllabus.manage',
    'fees.structure',
    'reports.read',
    'promotion.manage',
    'leave.read',
    'messages.send',
  ],
  teacher: [
    'notices.read',
    'attendance.mark',
    'homework.manage',
    'messages.send',
    'marks.enter',
    'lesson_plans.manage',
    'timetable.read',
    'leave.apply',
    'calendar.read',
  ],
  non_teaching_staff: [
    'notices.read',
    'tasks.work',
    'assets.manage',
    'leave.apply',
    'checkin.self',
    'calendar.read',
    'messages.send',
  ],
};

export function effectivePermissions(role: StaffRole, live: string[]): string[] {
  return [...new Set([...live, ...INTERIM[role]])].sort();
}
