import { Injectable, Optional } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { UsersService } from '../users/users.service.js';
import type { ListAuditLogsQuery } from './audit-logs.dto.js';
import type { AuditCategory, AuditModule } from '../generated/prisma/enums.js';
import type { Prisma } from '../generated/prisma/client.js';

export type AuditAction =
  | 'auth.login_succeeded'
  | 'auth.login_failed'
  | 'auth.login_rate_limited'
  | 'auth.logout'
  | 'auth.logout_all'
  | 'auth.session_revoked'
  | 'auth.refresh_reuse_detected'
  | 'auth.otp_requested'
  | 'auth.otp_rate_limited'
  | 'auth.otp_verified'
  | 'auth.otp_failed'
  | 'auth.otp_locked'
  | 'verification.submitted'
  | 'verification.approved'
  | 'verification.rejected'
  | 'directory.school_added'
  | 'platform.request'
  | 'account.password_changed'
  | 'account.password_change_skipped'
  | 'account.deletion_requested'
  | 'account.deletion_closed'
  | 'account.erased'
  | 'academics.year_created'
  | 'academics.year_updated'
  | 'academics.timings_saved'
  | 'academics.class_created'
  | 'academics.class_updated'
  | 'academics.section_created'
  | 'academics.section_updated'
  | 'academics.subject_created'
  | 'academics.subject_updated'
  | 'academics.class_subjects_set'
  | 'academics.medium_added'
  | 'academics.medium_removed'
  | 'school.profile_updated'
  | 'school.logo_updated'
  | 'syllabus.created'
  | 'syllabus.imported'
  | 'syllabus.published'
  | 'syllabus.unpublished'
  | 'syllabus.deleted'
  | 'syllabus.chapter_added'
  | 'syllabus.chapter_updated'
  | 'syllabus.chapter_deleted'
  | 'syllabus.chapters_reordered'
  | 'staff.designation_created'
  | 'staff.designation_updated'
  | 'staff.created'
  | 'staff.admin_workspace_created'
  | 'staff.updated'
  | 'staff.password_reset'
  | 'staff.assignment_started'
  | 'staff.assignment_ended'
  | 'permissions.granted'
  | 'permissions.revoked'
  | 'students.created'
  | 'students.updated'
  | 'students.enrolled'
  | 'students.password_reset'
  | 'approvals.created'
  | 'approvals.applied_directly'
  | 'approvals.approved'
  | 'approvals.rejected'
  | 'approvals.cancelled'
  | 'attendance.daily_saved'
  | 'attendance.period_saved'
  | 'attendance.period_copied'
  | 'attendance.mark_reset'
  | 'notices.published'
  | 'notices.withdrawn'
  | 'notices.updated'
  | 'calendar.holiday_added'
  | 'calendar.holiday_changed'
  | 'calendar.event_added'
  | 'calendar.cancelled'
  | 'timetable.saved'
  | 'leave.requested'
  | 'leave.approved'
  | 'leave.rejected'
  | 'leave.cancelled'
  | 'substitution.assigned'
  | 'substitution.changed'
  | 'substitution.cancelled'
  | 'exam.created'
  | 'exam.results_published'
  | 'marks.submitted'
  | 'marks.corrected'
  | 'homework.created'
  | 'homework.recorded';

/** A value safe to keep in audit metadata: never personal data, typed identifiers, codes or tokens. */
type Scalar = string | number | boolean;

export interface AuditEntry {
  action: AuditAction;
  /** Null for global events such as logins. */
  schoolId?: string | null;
  actorUserId?: string | null;
  /** A school role or a platform role. */
  actorRole?: string | null;
  module?: AuditModule;
  category?: AuditCategory;
  targetType?: string;
  targetId?: string;
  /** Record values before/after a change. Callers pass only the changed, non-secret fields. */
  oldValue?: Record<string, Scalar | null>;
  newValue?: Record<string, Scalar | null>;
  reason?: string;
  ip?: string | null;
  sessionId?: string | null;
  /** Never put personal data, identifiers typed by the user, passwords, codes or tokens here. */
  metadata?: Record<string, Scalar>;
}

/** Writes to the append-only audit_logs table (the app role can insert, never update or delete). */
@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    // Optional: unit tests build the service with Prisma alone (recording needs no names).
    @Optional() private readonly users?: UsersService,
  ) {}

  /**
   * The school's own entries (RLS: school_read), newest first. UUIDv7 ids follow creation time, so
   * the id is both the order and the cursor. Never the IP, session or metadata: who, what, when,
   * the changed values and the reason only.
   */
  async list(tenant: TenantContext, q: ListAuditLogsQuery) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.auditLog.findMany({
        where: {
          ...(q.module && { module: q.module }),
          ...(q.cursor && { id: { lt: q.cursor } }),
        },
        orderBy: { id: 'desc' },
        take: q.limit + 1,
        select: {
          id: true,
          createdAt: true,
          action: true,
          module: true,
          actorUserId: true,
          actorRole: true,
          targetType: true,
          targetId: true,
          oldValue: true,
          newValue: true,
          reason: true,
        },
      }),
    );
    const page = rows.slice(0, q.limit);
    const actorIds = [...new Set(page.map((r) => r.actorUserId).filter((x): x is string => !!x))];
    const names = (await this.users?.findNames(tenant.schoolId, actorIds)) ?? new Map();
    return {
      items: page.map(({ actorUserId, ...r }) => ({
        ...r,
        actorName: actorUserId ? (names.get(actorUserId) ?? null) : null,
      })),
      nextCursor: rows.length > q.limit ? page.at(-1)!.id : null,
    };
  }

  async record(entry: AuditEntry): Promise<void> {
    const data = toRow(entry);
    // createMany: an INSERT without RETURNING, since RLS hides global rows from reads.
    if (data.schoolId) {
      await withSchoolContext(this.prisma, data.schoolId, (tx) =>
        tx.auditLog.createMany({ data: [data] }),
      );
    } else {
      await this.prisma.auditLog.createMany({ data: [data] });
    }
  }

  /**
   * Writes the entry inside the caller's open transaction, so the audit row commits or rolls back
   * with the change it describes: a school-context one (approvals), or a user-context one for an
   * entry without a school (sign-in).
   */
  async recordIn(tx: Prisma.TransactionClient, entry: AuditEntry) {
    await tx.auditLog.createMany({ data: [toRow(entry)] });
  }
}

function toRow(entry: AuditEntry): Prisma.AuditLogCreateManyInput {
  return {
    action: entry.action,
    schoolId: entry.schoolId ?? null,
    actorUserId: entry.actorUserId ?? null,
    actorRole: entry.actorRole ?? null,
    module: entry.module ?? moduleOf(entry.action),
    category: entry.category ?? 'general',
    targetType: entry.targetType ?? null,
    targetId: entry.targetId ?? null,
    oldValue: entry.oldValue,
    newValue: entry.newValue,
    reason: entry.reason ?? null,
    ip: entry.ip ?? null,
    sessionId: entry.sessionId ?? null,
    metadata: entry.metadata ?? {},
  };
}

const MODULE_BY_PREFIX: Record<string, AuditModule> = {
  exam: 'exams',
  marks: 'exams',
  homework: 'homework',
  auth: 'auth',
  account: 'auth',
  directory: 'tenancy',
  permissions: 'tenancy',
  academics: 'academics',
  school: 'tenancy',
  syllabus: 'academics',
  staff: 'staff',
  students: 'students',
  approvals: 'approvals',
  attendance: 'attendance',
  notices: 'notices',
  calendar: 'calendar',
};

function moduleOf(action: AuditAction): AuditModule {
  return MODULE_BY_PREFIX[action.split('.')[0]!] ?? 'platform';
}
