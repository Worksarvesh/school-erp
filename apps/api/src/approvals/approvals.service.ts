import { CalendarService } from '../calendar/calendar.service.js';
import { HttpStatus, Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import {
  AccountsService,
  type IssuedCredentials,
  type PreparedPassword,
} from '../auth/accounts.service.js';
import { dbCall } from '../common/db-errors.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { ApprovalStatus, ApprovalType, Role } from '../generated/prisma/enums.js';
import { AssignmentsService } from '../staff/assignments.service.js';
import { StaffService } from '../staff/staff.service.js';
import { StudentsService } from '../students/students.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import {
  approversFor,
  canDecide,
  requesterRolesFor,
  ROLE_LABEL,
  seniorRole,
  TYPE_PERMISSION,
} from './approval-rules.js';
import type { CreateApprovalDto, ListApprovalsQuery } from './approvals.dto.js';
import { validatePayload, type ValidPayload } from './approvals.payloads.js';

type Tx = Prisma.TransactionClient;
interface Actor {
  membershipId: string;
  role: Role;
}

const PERSON = {
  select: { id: true, role: true, userId: true, user: { select: { fullName: true } } },
};
const SELECT = {
  id: true,
  type: true,
  title: true,
  scope: true,
  detail: true,
  payload: true,
  status: true,
  requesterRole: true,
  decidedRole: true,
  decidedAt: true,
  decisionNote: true,
  rejectReason: true,
  appliedRef: true,
  createdAt: true,
  updatedAt: true,
  requestedBy: PERSON,
  decidedBy: PERSON,
} as const;
type Row = Prisma.ApprovalRequestGetPayload<{ select: typeof SELECT }>;

const notFound = () =>
  new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Approval request not found');
const forbidden = (message: string) => new ApiException(HttpStatus.FORBIDDEN, 'forbidden', message);
const CONFLICT_MESSAGE = 'The change could not be applied, so the request is still pending';

/**
 * Approvals engine (slice 3 rest). Owns `approval_requests`.
 *
 * Every write runs in one school-context transaction together with its audit entry. A decision is
 * one conditional UPDATE (`WHERE id = ? AND status = 'pending'`): the first decision wins and any
 * later one gets 409 naming who decided. An approval applies its change (for example the new
 * teacher) in the same transaction, so a failed apply leaves the request pending.
 */
@Injectable()
export class ApprovalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly accounts: AccountsService,
    private readonly tenancy: TenancyService,
    private readonly staff: StaffService,
    private readonly students: StudentsService,
    private readonly assignments: AssignmentsService,
    private readonly calendar: CalendarService,
  ) {}

  /** Sends a request. A Principal's request applies at once and is stored as approved. */
  async create(tenant: TenantContext, dto: CreateApprovalDto) {
    const valid = validatePayload(dto.type, dto.payload);
    const extra = TYPE_PERMISSION[dto.type];
    if (
      extra &&
      (await this.tenancy.checkAccess(tenant.schoolId, tenant.userId, extra)) !== 'allowed'
    ) {
      throw forbidden('You cannot send this kind of request');
    }
    const prepared = await this.prepareFor(valid);

    const result = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          const me = await this.actor(tx, tenant);
          const direct = approversFor(me.role).length === 0;
          const created = await tx.approvalRequest.create({
            data: {
              schoolId: tenant.schoolId,
              type: dto.type,
              payload: payloadOf(valid) as Prisma.InputJsonObject,
              title: dto.title.trim(),
              scope: dto.scope?.trim() ?? '',
              detail: dto.detail?.trim() ?? '',
              requestedByMembership: me.membershipId,
              requesterRole: me.role,
              ...(direct && {
                status: 'approved',
                decidedByMembership: me.membershipId,
                decidedRole: me.role,
                decidedAt: new Date(),
              }),
            },
            select: { id: true },
          });
          await this.log(tx, tenant, me, 'approvals.created', created.id, { type: dto.type });
          let credentials: IssuedCredentials | undefined;
          if (direct) {
            const applied = await this.apply(tx, tenant, valid, created.id, prepared);
            credentials = applied.credentials;
            if (applied.ref) {
              await tx.approvalRequest.update({
                where: { id: created.id },
                data: { appliedRef: applied.ref },
                select: { id: true },
              });
            }
            await this.log(tx, tenant, me, 'approvals.applied_directly', created.id, {
              type: dto.type,
            });
          }
          const row = await tx.approvalRequest.findUniqueOrThrow({
            where: { id: created.id },
            select: SELECT,
          });
          return { row, credentials };
        }),
      { conflict: 'This change conflicts with an existing record' },
    );
    return {
      request: present(result.row),
      applied: result.row.status === 'approved',
      ...(result.credentials && { credentials: result.credentials }),
    };
  }

  /** The approver's list: requests the caller may decide, never their own. */
  async listForApprover(tenant: TenantContext, query: ListApprovalsQuery) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const me = await this.actor(tx, tenant);
      if (!approverRole(me.role)) {
        throw forbidden('Only the Principal or Vice Principal can see requests to decide');
      }
      return tx.approvalRequest.findMany({
        where: {
          status: query.status,
          requesterRole: { in: requesterRolesFor(me.role) },
          requestedBy: { userId: { not: tenant.userId } },
        },
        orderBy: { id: 'desc' },
        take: 500,
        select: SELECT,
      });
    });
    return { items: rows.map(present) };
  }

  /** The caller's own requests, newest first. */
  async listMine(tenant: TenantContext) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.approvalRequest.findMany({
        where: { requestedBy: { userId: tenant.userId } },
        orderBy: { id: 'desc' },
        take: 500,
        select: SELECT,
      }),
    );
    return { items: rows.map(present) };
  }

  /** One request: for its requester, or for a member who may decide it. */
  async get(tenant: TenantContext, id: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const found = await tx.approvalRequest.findUnique({ where: { id }, select: SELECT });
      if (!found) {
        throw notFound();
      }
      if (found.requestedBy.userId !== tenant.userId) {
        const me = await this.actor(tx, tenant);
        if (!canDecide(me.role, found.requesterRole)) {
          throw notFound();
        }
      }
      return found;
    });
    return present(row);
  }

  async approve(tenant: TenantContext, id: string, note?: string) {
    return this.decide(tenant, id, 'approved', note?.trim() || null);
  }

  async reject(tenant: TenantContext, id: string, reason: string) {
    return this.decide(tenant, id, 'rejected', reason.trim());
  }

  /** The requester withdraws a request that is still pending. */
  async cancel(tenant: TenantContext, id: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const found = await tx.approvalRequest.findUnique({ where: { id }, select: SELECT });
      if (!found) {
        throw notFound();
      }
      if (found.requestedBy.userId !== tenant.userId) {
        throw forbidden('Only the person who sent a request can cancel it');
      }
      const done = await tx.approvalRequest.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'cancelled', decidedAt: new Date() },
      });
      if (done.count === 0) {
        throw await this.alreadyDecided(tx, id);
      }
      const me = await this.actor(tx, tenant);
      await this.log(tx, tenant, me, 'approvals.cancelled', id, { type: found.type });
      return tx.approvalRequest.findUniqueOrThrow({ where: { id }, select: SELECT });
    });
    return present(row);
  }

  /**
   * One-time sign-in details for the account an approved staff or student request created. Only
   * the requester asks for them, once (a new temporary password, audited as a reset); a second
   * call is 409. The approval itself never shows a password to the approver and none is stored.
   */
  async credentials(tenant: TenantContext, id: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.approvalRequest.findUnique({ where: { id }, select: SELECT }),
    );
    if (!row) {
      throw notFound();
    }
    if (row.requestedBy.userId !== tenant.userId) {
      throw forbidden('Only the person who sent the request can get these sign-in details');
    }
    if (row.status !== 'approved' || !row.appliedRef) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'not_approved',
        'Sign-in details are available once the request is approved',
      );
    }
    const issue =
      row.type === 'student_admission'
        ? this.students.resetPassword.bind(this.students)
        : row.type === 'teacher_addition' || row.type === 'non_teaching_staff_addition'
          ? this.staff.resetPassword.bind(this.staff)
          : null;
    if (!issue) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'no_account',
        'This request does not add an account',
      );
    }
    // The database refuses the reset without this permission; say so as 403, not a 500.
    if (
      (await this.tenancy.checkAccess(tenant.schoolId, tenant.userId, 'credentials.reset')) !==
      'allowed'
    ) {
      throw forbidden('Ask the Principal or an Admin to reset this account’s password');
    }
    // Once only: later, the account's password is reset through the normal audited path.
    const claimed = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.approvalRequest.updateMany({
        where: { id, credentialsIssuedAt: null },
        data: { credentialsIssuedAt: new Date() },
      }),
    );
    if (claimed.count !== 1) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'already_issued',
        'Sign-in details for this account were already given out. Reset the password instead.',
      );
    }
    try {
      return await issue(tenant, row.appliedRef, 'Account approved');
    } catch (error) {
      // Nothing was issued: let the requester try again.
      await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
        tx.approvalRequest.update({ where: { id }, data: { credentialsIssuedAt: null } }),
      );
      throw error;
    }
  }

  // Decisions ---------------------------------------------------------------------------------------

  private async decide(
    tenant: TenantContext,
    id: string,
    status: Extract<ApprovalStatus, 'approved' | 'rejected'>,
    text: string | null,
  ) {
    // The payload is checked again before applying it; a password hash is made outside the
    // transaction (it is slow) and thrown away unless the requester later asks for sign-in details.
    const before = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.approvalRequest.findUnique({ where: { id }, select: { type: true, payload: true } }),
    );
    if (!before) {
      throw notFound();
    }
    const valid =
      status === 'approved'
        ? validatePayload(before.type, before.payload as Record<string, unknown>)
        : null;
    const prepared = valid ? await this.prepareFor(valid) : undefined;

    const row = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          const me = await this.actor(tx, tenant);
          const found = await tx.approvalRequest.findUnique({ where: { id }, select: SELECT });
          if (!found) {
            throw notFound();
          }
          if (found.requestedBy.userId === tenant.userId) {
            throw new ApiException(
              HttpStatus.FORBIDDEN,
              'self_approval',
              'You cannot decide your own request',
            );
          }
          if (!canDecide(me.role, found.requesterRole)) {
            throw forbidden(
              found.requesterRole === 'vice_principal'
                ? 'Only the Principal can decide a Vice Principal’s request'
                : 'Only the Principal or Vice Principal can decide this request',
            );
          }
          const done = await tx.approvalRequest.updateMany({
            where: { id, status: 'pending' },
            data: {
              status,
              decidedByMembership: me.membershipId,
              decidedRole: me.role,
              decidedAt: new Date(),
              ...(status === 'approved' ? { decisionNote: text } : { rejectReason: text }),
            },
          });
          if (done.count === 0) {
            throw await this.alreadyDecided(tx, id);
          }
          if (valid) {
            const requester = { schoolId: tenant.schoolId, userId: found.requestedBy.userId };
            const applied = await this.apply(tx, requester, valid, id, prepared);
            if (applied.ref) {
              await tx.approvalRequest.update({
                where: { id },
                data: { appliedRef: applied.ref },
                select: { id: true },
              });
            }
          }
          await this.log(
            tx,
            tenant,
            me,
            status === 'approved' ? 'approvals.approved' : 'approvals.rejected',
            id,
            { type: found.type },
            status === 'rejected' ? (text ?? undefined) : undefined,
          );
          return tx.approvalRequest.findUniqueOrThrow({ where: { id }, select: SELECT });
        }),
      { conflict: CONFLICT_MESSAGE },
    );
    return present(row);
  }

  /** 409 that says who decided the request (or that it was cancelled). */
  private async alreadyDecided(tx: Tx, id: string): Promise<ApiException> {
    const row = await tx.approvalRequest.findUnique({ where: { id }, select: SELECT });
    if (!row) {
      return notFound();
    }
    if (row.status === 'cancelled') {
      return new ApiException(
        HttpStatus.CONFLICT,
        'already_decided',
        'This request was cancelled by the person who sent it',
      );
    }
    const who = row.decidedBy
      ? `${row.decidedBy.user.fullName} (${ROLE_LABEL[row.decidedBy.role]})`
      : 'someone else';
    return new ApiException(
      HttpStatus.CONFLICT,
      'already_decided',
      `This request was already ${row.status} by ${who}`,
    );
  }

  /**
   * Applies an approved request inside the decision's transaction. `tenant` is the requester, who
   * holds the permission for the change. Types whose module is a later slice only record the
   * decision; the app applies them after approval (docs/api/3b-approvals.md).
   */
  private async apply(
    tx: Tx,
    tenant: TenantContext,
    valid: ValidPayload,
    requestId: string,
    prepared?: PreparedPassword,
  ): Promise<{ ref?: string; credentials?: IssuedCredentials }> {
    if (valid.kind === 'assignment') {
      const ref = await this.assignments.applyChange(tx, tenant, valid.dto, requestId);
      await this.audit.recordIn(tx, {
        action:
          valid.dto.action === 'assign' ? 'staff.assignment_started' : 'staff.assignment_ended',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'teacher_assignment',
        targetId: ref,
        newValue: { role: valid.dto.role, staffId: valid.dto.staffId },
      });
      return { ref };
    }
    if (valid.kind === 'holiday') {
      return { ref: await this.calendar.applyHoliday(tx, tenant, valid.data, requestId) };
    }
    if (valid.kind === 'staff') {
      const r = await this.staff.createForApproval(tx, tenant, valid.dto, prepared!, requestId);
      await this.audit.recordIn(tx, {
        action: 'staff.created',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'staff',
        targetId: r.staffId,
        newValue: { staffType: valid.dto.staffType },
      });
      return { ref: r.staffId, credentials: r.credentials };
    }
    if (valid.kind === 'student') {
      const r = await this.students.createForApproval(tx, tenant, valid.dto, prepared!);
      await this.audit.recordIn(tx, {
        action: 'students.created',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'student',
        targetId: r.studentId,
        newValue: { status: 'admitted', enrolled: Boolean(valid.dto.sectionId) },
      });
      return { ref: r.studentId, credentials: r.credentials };
    }
    return {};
  }

  private prepareFor(valid: ValidPayload): Promise<PreparedPassword | undefined> {
    return valid.kind === 'staff' || valid.kind === 'student'
      ? this.accounts.prepare()
      : Promise.resolve(undefined);
  }

  // Helpers -----------------------------------------------------------------------------------------

  /** The caller's membership in this school (their most senior staff role). */
  private async actor(tx: Tx, tenant: TenantContext): Promise<Actor> {
    const memberships = await tx.schoolMembership.findMany({
      where: { userId: tenant.userId, status: 'active' },
      select: { id: true, role: true },
    });
    const m = seniorRole(memberships);
    if (!m) {
      throw forbidden('Only staff can send or decide requests');
    }
    return { membershipId: m.id, role: m.role };
  }

  private log(
    tx: Tx,
    tenant: TenantContext,
    me: Actor,
    action:
      | 'approvals.created'
      | 'approvals.applied_directly'
      | 'approvals.approved'
      | 'approvals.rejected'
      | 'approvals.cancelled',
    id: string,
    newValue: { type: ApprovalType },
    reason?: string,
  ) {
    return this.audit.recordIn(tx, {
      action,
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      actorRole: me.role,
      targetType: 'approval_request',
      targetId: id,
      newValue,
      reason,
    });
  }
}

function approverRole(role: Role): boolean {
  return role === 'principal' || role === 'vice_principal';
}

function payloadOf(valid: ValidPayload): Record<string, unknown> {
  return valid.kind === 'record' || valid.kind === 'holiday' ? { ...valid.data } : { ...valid.dto };
}

/** API shape of a request. */
function present(row: Row) {
  const person = (p: Row['requestedBy'] | null) =>
    p && { membershipId: p.id, name: p.user.fullName, role: p.role };
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    scope: row.scope,
    detail: row.detail,
    payload: row.payload,
    status: row.status,
    requestedBy: person(row.requestedBy),
    requesterRole: row.requesterRole,
    approvers: approversFor(row.requesterRole),
    decidedBy: row.status === 'cancelled' ? null : person(row.decidedBy),
    decidedRole: row.decidedRole,
    decidedAt: row.decidedAt,
    decisionNote: row.decisionNote,
    rejectReason: row.rejectReason,
    appliedRef: row.appliedRef,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
