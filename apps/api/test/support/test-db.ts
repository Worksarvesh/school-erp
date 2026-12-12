import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { testDbUrl } from './test-db-url.js';

export { testDbUrl };

/**
 * Clears tenant data between test files. Leaves `permissions` and `role_permissions` alone:
 * they are reference data seeded by migrations.
 */
export async function truncateTenantData(owner: { query(sql: string): Promise<unknown> }) {
  await owner.query(
    `TRUNCATE audit_logs, account_deletion_requests, syllabus_chapters, syllabi, homework_records, homework, mark_entries, mark_sheets, exams, notifications, substitutions, leave_requests, timetable_slots, timetable_config, notice_sections, notices, calendar_events, attendance_marks, attendance_registers, user_permission_grants, teacher_assignments, approval_requests, otp_challenges, school_verification_requests, platform_staff, sessions,
      student_enrollments, students, staff_subjects, staff, staff_designations, class_subjects, subjects, sections,
      school_mediums,
      classes, school_timings, academic_years, credential_issuances, username_sequences,
      credentials, school_memberships, users, schools CASCADE`,
  );
}

/** Prisma client connected as the app role (no BYPASSRLS), like the running API. */
export function appPrisma(maxConnections: number): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: testDbUrl('DATABASE_URL'),
    max: maxConnections,
  });
  return new PrismaClient({ adapter });
}
