import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { dbCall } from '../common/db-errors.js';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StaffService, type StaffBrief } from '../staff/staff.service.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { periodTimes, TimetableService, type Slot } from '../timetable/timetable.service.js';
import type { ApplyLeaveDto, AssignSubstituteDto } from './leave.dto.js';

type Tx = Prisma.TransactionClient;

const err = (status: HttpStatus, code: string, message: string) =>
  new ApiException(status, code, message);

const DAY = 86_400_000;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The first period is the one daily attendance is taken in. */
export const ATTENDANCE_PERIOD = 1;

/** 0 = Monday ... 6 = Sunday. */
export function weekday(date: string): number {
  return (toDbDate(date).getUTCDay() + 6) % 7;
}

function dates(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = toDbDate(from).getTime(); t <= toDbDate(to).getTime(); t += DAY) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

function dayLabel(date: string): string {
  const d = toDbDate(date);
  return `${DAYS[weekday(date)]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const LEAVE = {
  id: true,
  staffId: true,
  leaveType: true,
  fromDate: true,
  toDate: true,
  reason: true,
  status: true,
  decidedBy: true,
  decidedAt: true,
  rejectReason: true,
  createdAt: true,
} as const;
type LeaveRow = Prisma.LeaveRequestGetPayload<{ select: typeof LEAVE }>;

const SUB = {
  id: true,
  date: true,
  sectionId: true,
  periodNo: true,
  subjectId: true,
  absentStaffId: true,
  substituteStaffId: true,
  leaveRequestId: true,
  status: true,
} as const;
type SubRow = Prisma.SubstitutionGetPayload<{ select: typeof SUB }>;

/**
 * Staff leave and substitute cover (`leave_requests`, `substitutions`, owned by this module).
 * Staff apply; members with leave.decide approve or reject (never their own request). For each
 * period an approved leave leaves uncovered, members with substitutions.manage assign a teacher
 * who is free then. The substitute may take that class's attendance on that date only.
 */
@Injectable()
export class LeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly staff: StaffService,
    private readonly tenancy: TenancyService,
    private readonly timetable: TimetableService,
    private readonly academics: AcademicsService,
    private readonly calendar: CalendarService,
    private readonly notifications: NotificationsService,
  ) {}

  // ---------- leave requests ----------

  async apply(tenant: TenantContext, dto: ApplyLeaveDto) {
    const me = await this.me(tenant);
    if (dto.from < todayInIndia()) {
      throw err(HttpStatus.BAD_REQUEST, 'past_date', 'Leave cannot start on a past day');
    }
    if (dto.to < dto.from) {
      throw err(HttpStatus.BAD_REQUEST, 'bad_range', '"to" must be on or after "from"');
    }
    if (dates(dto.from, dto.to).length > 61) {
      throw err(HttpStatus.BAD_REQUEST, 'range_too_long', 'Apply for at most 61 days at a time');
    }
    const deciders = await this.tenancy.membersWithPermission(tenant.schoolId, 'leave.decide');
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const overlap = await tx.leaveRequest.count({
        where: {
          staffId: me.id,
          status: { in: ['pending', 'approved'] },
          fromDate: { lte: toDbDate(dto.to) },
          toDate: { gte: toDbDate(dto.from) },
        },
      });
      if (overlap) {
        throw err(HttpStatus.CONFLICT, 'overlap', 'You already have leave on some of these days');
      }
      const created = await tx.leaveRequest.create({
        data: {
          schoolId: tenant.schoolId,
          staffId: me.id,
          leaveType: dto.leaveType,
          fromDate: toDbDate(dto.from),
          toDate: toDbDate(dto.to),
          reason: dto.reason.trim(),
          createdBy: tenant.userId,
        },
        select: LEAVE,
      });
      await this.audit.recordIn(tx, {
        action: 'leave.requested',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'leave_request',
        targetId: created.id,
        metadata: { from: dto.from, to: dto.to, leaveType: dto.leaveType },
      });
      await this.notifications.notifyIn(tx, tenant, deciders, {
        kind: 'leave.requested',
        title: `${me.fullName} applied for leave`,
        body: `${this.range(dto.from, dto.to)}: ${dto.reason.trim()}`,
        data: { leaveId: created.id },
      });
      return created;
    });
    return this.present(row, new Map([[me.id, me]]));
  }

  async mine(tenant: TenantContext) {
    const me = await this.staffOf(tenant);
    // A member without a staff record (e.g. the Principal) has no leave of their own.
    if (!me) return { items: [] };
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.leaveRequest.findMany({
        where: { staffId: me.id },
        orderBy: [{ fromDate: 'desc' }, { id: 'desc' }],
        take: 100,
        select: LEAVE,
      }),
    );
    const names = await this.deciderNames(tenant, rows);
    return {
      items: rows.map((r) => ({
        ...this.present(r, new Map([[me.id, me]])),
        decidedByName: r.decidedBy ? (names.get(r.decidedBy) ?? null) : null,
      })),
    };
  }

  async list(tenant: TenantContext, status?: LeaveRow['status']) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.leaveRequest.findMany({
        where: status ? { status } : {},
        orderBy: [{ fromDate: 'desc' }, { id: 'desc' }],
        take: 200,
        select: LEAVE,
      }),
    );
    const staff = await this.staffMap(
      tenant.schoolId,
      rows.map((r) => r.staffId),
    );
    const counts = await this.affectedCounts(tenant, rows);
    return {
      items: rows.map((r) => ({
        ...this.present(r, staff),
        affectedPeriods: counts.get(r.id) ?? 0,
      })),
    };
  }

  async detail(tenant: TenantContext, id: string) {
    const row = await this.find(tenant, id);
    const staff = await this.staffMap(tenant.schoolId, [row.staffId]);
    const names = await this.deciderNames(tenant, [row]);
    const periods = await this.affected(
      tenant,
      row.staffId,
      fromDbDate(row.fromDate),
      fromDbDate(row.toDate),
    );
    return {
      ...this.present(row, staff),
      decidedByName: row.decidedBy ? (names.get(row.decidedBy) ?? null) : null,
      mine: staff.get(row.staffId)?.userId === tenant.userId,
      periods,
    };
  }

  async approve(tenant: TenantContext, id: string) {
    return this.decide(tenant, id, 'approved');
  }

  async reject(tenant: TenantContext, id: string, reason: string) {
    return this.decide(tenant, id, 'rejected', reason.trim());
  }

  /** The applicant withdraws a request nobody has decided yet. */
  async cancel(tenant: TenantContext, id: string) {
    const me = await this.staffOf(tenant);
    await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const row = me
        ? await tx.leaveRequest.findFirst({
            where: { id, staffId: me.id },
            select: { status: true },
          })
        : null;
      if (!row) throw err(HttpStatus.NOT_FOUND, 'not_found', 'Leave request not found');
      if (row.status !== 'pending') {
        throw err(HttpStatus.CONFLICT, 'not_pending', 'This request was already decided');
      }
      await tx.leaveRequest.update({ where: { id }, data: { status: 'cancelled' } });
      await this.audit.recordIn(tx, {
        action: 'leave.cancelled',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'leave_request',
        targetId: id,
      });
    });
    return this.detail(tenant, id);
  }

  private async decide(
    tenant: TenantContext,
    id: string,
    status: 'approved' | 'rejected',
    rejectReason?: string,
  ) {
    const row = await this.find(tenant, id);
    const staff = await this.staffMap(tenant.schoolId, [row.staffId]);
    const applicant = staff.get(row.staffId);
    if (applicant?.userId === tenant.userId) {
      throw err(HttpStatus.FORBIDDEN, 'own_request', 'You cannot decide your own leave');
    }
    await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const { count } = await tx.leaveRequest.updateMany({
        where: { id, status: 'pending' },
        data: {
          status,
          decidedBy: tenant.userId,
          decidedAt: new Date(),
          rejectReason: rejectReason ?? null,
        },
      });
      if (!count) {
        throw err(HttpStatus.CONFLICT, 'not_pending', 'This request was already decided');
      }
      await this.audit.recordIn(tx, {
        action: status === 'approved' ? 'leave.approved' : 'leave.rejected',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'leave_request',
        targetId: id,
        metadata: { reason: rejectReason ?? '' },
      });
      if (applicant) {
        const when = this.range(fromDbDate(row.fromDate), fromDbDate(row.toDate));
        await this.notifications.notifyIn(tx, tenant, [applicant.userId], {
          kind: `leave.${status}`,
          title: status === 'approved' ? 'Leave approved' : 'Leave rejected',
          body: status === 'approved' ? when : `${when}: ${rejectReason}`,
          data: { leaveId: id },
        });
      }
    });
    return this.detail(tenant, id);
  }

  // ---------- substitutions ----------

  /** Teaching staff free in that period on that date: not on leave, no class, no other cover. */
  async free(tenant: TenantContext, date: string, periodNo: number, subjectId?: string) {
    const list = await this.freeTeachers(tenant, date, periodNo);
    return {
      items: list
        .map((t) => ({
          staffId: t.id,
          fullName: t.fullName,
          subjects: t.subjects.map((s) => s.name),
          sameSubject: !!subjectId && t.subjects.some((s) => s.id === subjectId),
          substitutionsToday: t.today,
        }))
        .sort(
          (a, b) =>
            Number(b.sameSubject) - Number(a.sameSubject) ||
            a.substitutionsToday - b.substitutionsToday ||
            a.fullName.localeCompare(b.fullName),
        ),
    };
  }

  async assign(tenant: TenantContext, dto: AssignSubstituteDto) {
    if (dto.date < todayInIndia()) {
      throw err(HttpStatus.BAD_REQUEST, 'past_date', 'Substitutes are assigned for today or later');
    }
    const slot = (
      await this.timetable.slots(tenant.schoolId, {
        sectionId: dto.sectionId,
        day: weekday(dto.date),
        periodNo: dto.periodNo,
      })
    )[0];
    if (!slot) {
      throw err(HttpStatus.NOT_FOUND, 'no_period', 'This class has no such period that day');
    }
    const leave = await this.leaveOn(tenant, slot.staffId, dto.date);
    if (!leave) {
      throw err(
        HttpStatus.CONFLICT,
        'teacher_not_on_leave',
        'The class teacher of this period is not on approved leave that day',
      );
    }
    await this.assertFree(tenant, dto.substituteStaffId, dto.date, dto.periodNo);
    const id = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          const created = await tx.substitution.create({
            data: {
              schoolId: tenant.schoolId,
              date: toDbDate(dto.date),
              sectionId: dto.sectionId,
              periodNo: dto.periodNo,
              subjectId: slot.subjectId,
              absentStaffId: slot.staffId,
              substituteStaffId: dto.substituteStaffId,
              leaveRequestId: leave,
              createdBy: tenant.userId,
            },
            select: SUB,
          });
          await this.audit.recordIn(tx, {
            action: 'substitution.assigned',
            schoolId: tenant.schoolId,
            actorUserId: tenant.userId,
            targetType: 'substitution',
            targetId: created.id,
            metadata: { date: dto.date, periodNo: dto.periodNo, sectionId: dto.sectionId },
          });
          await this.tellSubstitute(tx, tenant, created, 'assigned');
          return created.id;
        }),
      { conflict: 'This period already has a substitute' },
    );
    return this.subDetail(tenant, id);
  }

  /** Moves the cover to another free teacher; both teachers are told. */
  async change(tenant: TenantContext, id: string, substituteStaffId: string) {
    const old = await this.activeSub(tenant, id);
    if (old.substituteStaffId === substituteStaffId) return this.subDetail(tenant, id);
    const date = fromDbDate(old.date);
    if (date < todayInIndia()) {
      throw err(HttpStatus.CONFLICT, 'day_over', 'This day is over');
    }
    await this.assertFree(tenant, substituteStaffId, date, old.periodNo);
    const newId = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          await tx.substitution.update({
            where: { id },
            data: { status: 'cancelled', cancelledBy: tenant.userId, cancelledAt: new Date() },
          });
          const created = await tx.substitution.create({
            data: {
              schoolId: tenant.schoolId,
              date: old.date,
              sectionId: old.sectionId,
              periodNo: old.periodNo,
              subjectId: old.subjectId,
              absentStaffId: old.absentStaffId,
              substituteStaffId,
              leaveRequestId: old.leaveRequestId,
              createdBy: tenant.userId,
            },
            select: SUB,
          });
          await this.audit.recordIn(tx, {
            action: 'substitution.changed',
            schoolId: tenant.schoolId,
            actorUserId: tenant.userId,
            targetType: 'substitution',
            targetId: created.id,
            metadata: { replaces: id, from: old.substituteStaffId, to: substituteStaffId },
          });
          await this.tellSubstitute(tx, tenant, old, 'removed');
          await this.tellSubstitute(tx, tenant, created, 'assigned');
          return created.id;
        }),
      { conflict: 'This teacher already covers another class in this period' },
    );
    return this.subDetail(tenant, newId);
  }

  async cancelSub(tenant: TenantContext, id: string) {
    const old = await this.activeSub(tenant, id);
    await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      await tx.substitution.update({
        where: { id },
        data: { status: 'cancelled', cancelledBy: tenant.userId, cancelledAt: new Date() },
      });
      await this.audit.recordIn(tx, {
        action: 'substitution.cancelled',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'substitution',
        targetId: id,
      });
      await this.tellSubstitute(tx, tenant, old, 'removed');
    });
    return this.subDetail(tenant, id);
  }

  /** Every period left by approved leave on one date, covered or not (Today's Substitutions). */
  async day(tenant: TenantContext, date = todayInIndia()) {
    const leaves = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.leaveRequest.findMany({
        where: {
          status: 'approved',
          fromDate: { lte: toDbDate(date) },
          toDate: { gte: toDbDate(date) },
        },
        select: { id: true, staffId: true },
      }),
    );
    const periods = (
      await Promise.all(leaves.map((l) => this.affected(tenant, l.staffId, date, date)))
    ).flat();
    const covered = periods.filter((p) => p.substitution).length;
    return {
      date,
      absentTeachers: leaves.length,
      covered,
      uncovered: periods.length - covered,
      periods: periods.sort(
        (a, b) => a.periodNo - b.periodNo || a.sectionLabel.localeCompare(b.sectionLabel),
      ),
    };
  }

  /** The signed-in teacher's cover on one date (default today). */
  async mineSubs(tenant: TenantContext, date = todayInIndia()) {
    const me = await this.staffOf(tenant);
    if (!me) return { date, items: [] };
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.substitution.findMany({
        where: { substituteStaffId: me.id, date: toDbDate(date), status: 'active' },
        orderBy: { periodNo: 'asc' },
        select: SUB,
      }),
    );
    return { date, items: await this.presentSubs(tenant, rows) };
  }

  /**
   * For the attendance module: the signed-in staff member's active cover of one section on one
   * date (period numbers), empty when none.
   */
  async coverOf(
    schoolId: string,
    userId: string,
    date: string,
  ): Promise<
    {
      id: string;
      sectionId: string;
      periodNo: number;
      subjectId: string | null;
      absentStaffId: string;
    }[]
  > {
    const me = (await this.staff.brief(schoolId, { userId }))[0];
    if (!me) return [];
    return withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.substitution.findMany({
        where: { substituteStaffId: me.id, date: toDbDate(date), status: 'active' },
        orderBy: { periodNo: 'asc' },
        select: { id: true, sectionId: true, periodNo: true, subjectId: true, absentStaffId: true },
      }),
    );
  }

  /** The signed-in staff member's own active cover by id (any date), or null. */
  async ownCover(schoolId: string, userId: string, id: string) {
    const me = (await this.staff.brief(schoolId, { userId }))[0];
    if (!me) return null;
    const row = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.substitution.findFirst({
        where: { id, substituteStaffId: me.id, status: 'active' },
        select: { id: true, date: true, sectionId: true, periodNo: true },
      }),
    );
    return row && { ...row, date: fromDbDate(row.date) };
  }

  // ---------- helpers ----------

  private async staffOf(tenant: TenantContext): Promise<StaffBrief | undefined> {
    return (await this.staff.brief(tenant.schoolId, { userId: tenant.userId }))[0];
  }

  private async me(tenant: TenantContext): Promise<StaffBrief> {
    const me = await this.staffOf(tenant);
    if (!me) {
      throw err(HttpStatus.FORBIDDEN, 'not_staff', 'Only staff members have leave');
    }
    return me;
  }

  private async find(tenant: TenantContext, id: string): Promise<LeaveRow> {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.leaveRequest.findUnique({ where: { id }, select: LEAVE }),
    );
    if (!row) throw err(HttpStatus.NOT_FOUND, 'not_found', 'Leave request not found');
    return row;
  }

  private async staffMap(schoolId: string, ids: string[]): Promise<Map<string, StaffBrief>> {
    if (!ids.length) return new Map();
    const rows = await this.staff.brief(schoolId, { ids: [...new Set(ids)] });
    return new Map(rows.map((r) => [r.id, r]));
  }

  /** Deciders who are staff show their name; anyone else (the Principal) shows "Principal". */
  private async deciderNames(tenant: TenantContext, rows: { decidedBy: string | null }[]) {
    const ids = [...new Set(rows.flatMap((r) => (r.decidedBy ? [r.decidedBy] : [])))];
    const out = new Map<string, string>();
    if (!ids.length) return out;
    const staff = await this.staff.brief(tenant.schoolId, { userIds: ids });
    for (const id of ids) {
      out.set(id, staff.find((s) => s.userId === id)?.fullName ?? 'Principal');
    }
    return out;
  }

  private range(from: string, to: string) {
    return from === to ? dayLabel(from) : `${dayLabel(from)} – ${dayLabel(to)}`;
  }

  private present(r: LeaveRow, staff: Map<string, StaffBrief>) {
    const from = fromDbDate(r.fromDate);
    const to = fromDbDate(r.toDate);
    return {
      id: r.id,
      staffId: r.staffId,
      staffName: staff.get(r.staffId)?.fullName ?? null,
      leaveType: r.leaveType,
      from,
      to,
      days: dates(from, to).length,
      reason: r.reason,
      status: r.status,
      decidedAt: r.decidedAt?.toISOString() ?? null,
      rejectReason: r.rejectReason,
      createdAt: r.createdAt.toISOString(),
    };
  }

  /** School days (no Sunday, no student holiday) between two dates. */
  private async schoolDays(tenant: TenantContext, from: string, to: string): Promise<string[]> {
    const cal = await this.calendar.list(tenant, from, to);
    const off = cal.items.filter(
      (e) => e.holiday && (e.audience === 'whole_school' || e.audience === 'students'),
    );
    return dates(from, to).filter(
      (d) => weekday(d) !== 6 && !off.some((e) => e.startsOn <= d && d <= e.endsOn),
    );
  }

  /** Every period a teacher would have taught between two dates, with its cover if any. */
  private async affected(tenant: TenantContext, staffId: string, from: string, to: string) {
    const [slots, days, config] = await Promise.all([
      this.timetable.slots(tenant.schoolId, { staffId }),
      this.schoolDays(tenant, from, to),
      this.timetable.config(tenant.schoolId),
    ]);
    const list: (Slot & { date: string })[] = days.flatMap((date) =>
      slots.filter((s) => s.day === weekday(date)).map((s) => ({ ...s, date })),
    );
    const subs = list.length
      ? await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
          tx.substitution.findMany({
            where: {
              status: 'active',
              date: { gte: toDbDate(from), lte: toDbDate(to) },
              sectionId: { in: [...new Set(list.map((p) => p.sectionId))] },
            },
            select: SUB,
          }),
        )
      : [];
    const [sections, subjects, staff] = await Promise.all([
      this.academics.sectionLabels(
        tenant.schoolId,
        list.map((p) => p.sectionId),
      ),
      this.academics.subjectLabels(
        tenant.schoolId,
        list.flatMap((p) => (p.subjectId ? [p.subjectId] : [])),
      ),
      this.staffMap(tenant.schoolId, [staffId, ...subs.map((s) => s.substituteStaffId)]),
    ]);
    return list.map((p) => {
      const sub = subs.find(
        (s) =>
          fromDbDate(s.date) === p.date && s.sectionId === p.sectionId && s.periodNo === p.periodNo,
      );
      const label = sections.get(p.sectionId);
      return {
        date: p.date,
        dayLabel: dayLabel(p.date),
        periodNo: p.periodNo,
        ...periodTimes(config, p.periodNo),
        sectionId: p.sectionId,
        sectionLabel: label ? `${label.className.replace(/^Class\s+/i, '')}-${label.name}` : '',
        subjectId: p.subjectId,
        subjectName: p.subjectId ? (subjects.get(p.subjectId) ?? null) : null,
        absentStaffId: staffId,
        absentStaffName: staff.get(staffId)?.fullName ?? null,
        attendancePeriod: p.periodNo === ATTENDANCE_PERIOD,
        substitution: sub
          ? {
              id: sub.id,
              substituteStaffId: sub.substituteStaffId,
              substituteName: staff.get(sub.substituteStaffId)?.fullName ?? null,
            }
          : null,
      };
    });
  }

  private async affectedCounts(tenant: TenantContext, rows: LeaveRow[]) {
    const out = new Map<string, number>();
    if (!rows.length) return out;
    const slots = await this.timetable.slots(tenant.schoolId, {});
    for (const r of rows) {
      const days = dates(fromDbDate(r.fromDate), fromDbDate(r.toDate)).filter(
        (d) => weekday(d) !== 6,
      );
      const mine = slots.filter((s) => s.staffId === r.staffId);
      out.set(
        r.id,
        days.reduce((n, d) => n + mine.filter((s) => s.day === weekday(d)).length, 0),
      );
    }
    return out;
  }

  /** The approved leave of a staff member covering a date, or null. */
  private async leaveOn(tenant: TenantContext, staffId: string, date: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.leaveRequest.findFirst({
        where: {
          staffId,
          status: 'approved',
          fromDate: { lte: toDbDate(date) },
          toDate: { gte: toDbDate(date) },
        },
        select: { id: true },
      }),
    );
    return row?.id ?? null;
  }

  private async freeTeachers(tenant: TenantContext, date: string, periodNo: number) {
    const day = weekday(date);
    if (day === 6) return [];
    const [teachers, busy, onLeave, subs] = await Promise.all([
      this.staff.brief(tenant.schoolId, { teachingOnly: true }),
      this.timetable.slots(tenant.schoolId, { day, periodNo }),
      withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
        tx.leaveRequest.findMany({
          where: {
            status: 'approved',
            fromDate: { lte: toDbDate(date) },
            toDate: { gte: toDbDate(date) },
          },
          select: { staffId: true },
        }),
      ),
      withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
        tx.substitution.findMany({
          where: { status: 'active', date: toDbDate(date) },
          select: { substituteStaffId: true, periodNo: true },
        }),
      ),
    ]);
    const out = new Set([
      ...busy.map((s) => s.staffId),
      ...onLeave.map((l) => l.staffId),
      ...subs.filter((s) => s.periodNo === periodNo).map((s) => s.substituteStaffId),
    ]);
    return teachers
      .filter((t) => !out.has(t.id))
      .map((t) => ({ ...t, today: subs.filter((s) => s.substituteStaffId === t.id).length }));
  }

  private async assertFree(tenant: TenantContext, staffId: string, date: string, periodNo: number) {
    const free = await this.freeTeachers(tenant, date, periodNo);
    if (!free.some((t) => t.id === staffId)) {
      throw err(
        HttpStatus.CONFLICT,
        'not_free',
        'This teacher is not free in that period (class, leave or other cover)',
      );
    }
  }

  private async activeSub(tenant: TenantContext, id: string): Promise<SubRow> {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.substitution.findUnique({ where: { id }, select: SUB }),
    );
    if (!row) throw err(HttpStatus.NOT_FOUND, 'not_found', 'Substitution not found');
    if (row.status !== 'active') {
      throw err(HttpStatus.CONFLICT, 'cancelled', 'This substitution was cancelled');
    }
    return row;
  }

  private async subDetail(tenant: TenantContext, id: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.substitution.findUniqueOrThrow({ where: { id }, select: SUB }),
    );
    return (await this.presentSubs(tenant, [row]))[0]!;
  }

  private async presentSubs(tenant: TenantContext, rows: SubRow[]) {
    const [sections, subjects, staff, config] = await Promise.all([
      this.academics.sectionLabels(
        tenant.schoolId,
        rows.map((r) => r.sectionId),
      ),
      this.academics.subjectLabels(
        tenant.schoolId,
        rows.flatMap((r) => (r.subjectId ? [r.subjectId] : [])),
      ),
      this.staffMap(
        tenant.schoolId,
        rows.flatMap((r) => [r.absentStaffId, r.substituteStaffId]),
      ),
      this.timetable.config(tenant.schoolId),
    ]);
    return rows.map((r) => {
      const label = sections.get(r.sectionId);
      const date = fromDbDate(r.date);
      return {
        id: r.id,
        date,
        dayLabel: dayLabel(date),
        periodNo: r.periodNo,
        ...periodTimes(config, r.periodNo),
        sectionId: r.sectionId,
        sectionLabel: label ? `${label.className.replace(/^Class\s+/i, '')}-${label.name}` : '',
        subjectId: r.subjectId,
        subjectName: r.subjectId ? (subjects.get(r.subjectId) ?? null) : null,
        absentStaffId: r.absentStaffId,
        absentStaffName: staff.get(r.absentStaffId)?.fullName ?? null,
        substituteStaffId: r.substituteStaffId,
        substituteName: staff.get(r.substituteStaffId)?.fullName ?? null,
        attendancePeriod: r.periodNo === ATTENDANCE_PERIOD,
        status: r.status,
      };
    });
  }

  private async tellSubstitute(
    tx: Tx,
    tenant: TenantContext,
    s: SubRow,
    what: 'assigned' | 'removed',
  ) {
    const [teacher] = await this.staff.brief(tenant.schoolId, { ids: [s.substituteStaffId] });
    if (!teacher) return;
    const [view] = await this.presentSubs(tenant, [s]);
    const what2 = `Class ${view!.sectionLabel}, Period ${s.periodNo}${
      view!.subjectName ? `, ${view!.subjectName}` : ''
    }, ${fromDbDate(s.date) === todayInIndia() ? 'today' : view!.dayLabel}`;
    await this.notifications.notifyIn(tx, tenant, [teacher.userId], {
      kind: what === 'assigned' ? 'substitution.assigned' : 'substitution.removed',
      title: what === 'assigned' ? 'You have a substitution' : 'Substitution cancelled',
      body: what2,
      data: { substitutionId: s.id, sectionId: s.sectionId, date: fromDbDate(s.date) },
    });
  }
}
