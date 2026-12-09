import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { ATTENDANCE_PERIOD, LeaveService } from '../leave/leave.service.js';
import { StaffService } from '../staff/staff.service.js';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { uuidv7 } from '../common/uuid.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { Prisma } from '../generated/prisma/client.js';
import { AssignmentsService } from '../staff/assignments.service.js';
import { StudentsService } from '../students/students.service.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type {
  MarkDto,
  PeriodRefDto,
  ResetMarkDto,
  SaveDailyDto,
  SavePeriodDto,
} from './attendance.dto.js';

type Tx = Prisma.TransactionClient;

const REGISTER = {
  id: true,
  sectionId: true,
  date: true,
  kind: true,
  periodNo: true,
  subjectId: true,
  source: true,
  copiedFromId: true,
  takenBy: true,
  substitutionId: true,
  updatedAt: true,
  marks: { select: { studentId: true, status: true } },
} as const;

type RegisterRow = Prisma.AttendanceRegisterGetPayload<{ select: typeof REGISTER }>;

const err = (status: HttpStatus, code: string, message: string) =>
  new ApiException(status, code, message);

/**
 * Attendance registers (`attendance_registers`, `attendance_marks`, owned by this module).
 * Daily: the section's class teacher. Period: the section's subject teacher for that subject, or
 * its class teacher. Teachers save only today's sheets; only members with attendance.manage (Admin)
 * correct a sheet afterwards (or one they do not teach), with a reason, and the audit entry keeps
 * each student's old and new status (user decision 2026-12-09). Saving replaces the whole sheet,
 * so a retried request changes nothing.
 */
@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly tenancy: TenancyService,
    private readonly assignments: AssignmentsService,
    private readonly students: StudentsService,
    private readonly academics: AcademicsService,
    private readonly calendar: CalendarService,
    private readonly leave: LeaveService,
    private readonly staff: StaffService,
  ) {}

  /** Sections the signed-in teacher takes attendance for, with the subjects they teach there. */
  async mine(tenant: TenantContext) {
    const t = await this.assignments.teachingOf(tenant.schoolId, tenant.userId);
    const sectionIds = [
      ...new Set([
        ...(t.classTeacherSectionId ? [t.classTeacherSectionId] : []),
        ...t.subjects.map((s) => s.sectionId),
      ]),
    ];
    const [sections, subjects] = await Promise.all([
      this.academics.sectionLabels(tenant.schoolId, sectionIds),
      this.academics.subjectLabels(
        tenant.schoolId,
        t.subjects.map((s) => s.subjectId),
      ),
    ]);
    return {
      today: todayInIndia(),
      items: sectionIds.map((id) => {
        const label = sections.get(id);
        return {
          sectionId: id,
          className: label?.className ?? null,
          sectionName: label?.name ?? null,
          classTeacher: id === t.classTeacherSectionId,
          subjects: t.subjects
            .filter((s) => s.sectionId === id)
            .map((s) => ({ id: s.subjectId, name: subjects.get(s.subjectId) ?? null })),
        };
      }),
    };
  }

  /** The roster and every register of one section on one day. */
  async registers(tenant: TenantContext, sectionId: string, date: string) {
    const roster = await this.roster(tenant, sectionId);
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.attendanceRegister.findMany({
        where: { sectionId, date: toDbDate(date) },
        orderBy: [{ kind: 'asc' }, { periodNo: 'asc' }],
        select: REGISTER,
      }),
    );
    const subjects = await this.academics.subjectLabels(
      tenant.schoolId,
      rows.flatMap((r) => (r.subjectId ? [r.subjectId] : [])),
    );
    const daily = rows.find((r) => r.kind === 'daily');
    const names = await this.takerNames(
      tenant,
      rows.map((r) => r.takenBy),
    );
    const named = (r: RegisterRow) => ({
      ...present(r, subjects),
      takenByName: names.get(r.takenBy) ?? null,
    });
    return {
      sectionId,
      date,
      roster,
      daily: daily ? named(daily) : null,
      periods: rows.filter((r) => r.kind === 'period').map(named),
    };
  }

  /**
   * The substitute's view of a class they cover: only their own active cover, only on its date.
   * Attendance is taken in the first period; a sheet someone else saved is read-only.
   */
  async substituteClass(tenant: TenantContext, substitutionId: string) {
    const cover = await this.leave.ownCover(tenant.schoolId, tenant.userId, substitutionId);
    if (!cover) {
      throw err(HttpStatus.NOT_FOUND, 'not_found', 'Substitution not found');
    }
    if (cover.date !== todayInIndia()) {
      throw err(
        HttpStatus.FORBIDDEN,
        'not_today',
        'You can open this class only on the day you cover it',
      );
    }
    const view = await this.registers(tenant, cover.sectionId, cover.date);
    const daily = view.daily;
    return {
      substitutionId,
      sectionId: cover.sectionId,
      date: cover.date,
      periodNo: cover.periodNo,
      attendancePeriod: cover.periodNo === ATTENDANCE_PERIOD,
      canMark: cover.periodNo === ATTENDANCE_PERIOD && (!daily || daily.takenBy === tenant.userId),
      roster: view.roster,
      daily,
    };
  }

  /** Whether each section's daily sheet of a date is saved (Today's Substitutions). */
  async dailyStatus(tenant: TenantContext, date: string) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.attendanceRegister.findMany({
        where: { date: toDbDate(date), kind: 'daily' },
        select: {
          sectionId: true,
          takenBy: true,
          substitutionId: true,
          marks: { select: { status: true } },
        },
      }),
    );
    const names = await this.takerNames(
      tenant,
      rows.map((r) => r.takenBy),
    );
    return {
      date,
      marked: rows.map((r) => ({
        sectionId: r.sectionId,
        takenByName: names.get(r.takenBy) ?? null,
        bySubstitute: !!r.substitutionId,
        // Counts for the dashboards' "Attendance today".
        present: r.marks.filter((m) => m.status === 'present').length,
        total: r.marks.length,
      })),
    };
  }

  private async takerNames(tenant: TenantContext, userIds: string[]) {
    const ids = [...new Set(userIds)];
    const staff = ids.length ? await this.staff.brief(tenant.schoolId, { userIds: ids }) : [];
    return new Map(staff.map((x) => [x.userId, x.fullName]));
  }

  /**
   * One month of the section's daily (class teacher) attendance: each day with its counts and the
   * absent students, each student's present/absent days and percentage, and the student holidays.
   * Days without a daily sheet count for nobody.
   */
  async month(tenant: TenantContext, sectionId: string, month: string) {
    const roster = await this.roster(tenant, sectionId);
    const from = `${month}-01`;
    const last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
    const to = `${month}-${String(last).padStart(2, '0')}`;
    const [rows, events] = await Promise.all([
      withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
        tx.attendanceRegister.findMany({
          where: { sectionId, kind: 'daily', date: { gte: toDbDate(from), lte: toDbDate(to) } },
          orderBy: { date: 'asc' },
          select: { date: true, marks: { select: { studentId: true, status: true } } },
        }),
      ),
      this.calendar.list(tenant, from, to),
    ]);
    const holidays = events.items
      .filter((e) => e.holiday && (e.audience === 'whole_school' || e.audience === 'students'))
      .map((e) => ({ name: e.name, startsOn: e.startsOn, endsOn: e.endsOn }));
    const onRoster = new Set(roster.map((r) => r.studentId));
    const per = new Map(roster.map((r) => [r.studentId, { present: 0, absent: 0 }]));
    const days = rows.map((r) => {
      const marks = r.marks.filter((m) => onRoster.has(m.studentId));
      for (const m of marks) {
        const p = per.get(m.studentId)!;
        if (m.status === 'present') p.present++;
        else p.absent++;
      }
      return {
        date: fromDbDate(r.date),
        ...counts(marks),
        absentIds: marks.filter((m) => m.status === 'absent').map((m) => m.studentId),
      };
    });
    const pct = (p: number, a: number) => (p + a ? Math.round((p * 1000) / (p + a)) / 10 : null);
    const total = days.reduce(
      (t, d) => ({ present: t.present + d.present, absent: t.absent + d.absent }),
      { present: 0, absent: 0 },
    );
    return {
      sectionId,
      month,
      from,
      to,
      today: todayInIndia(),
      days,
      holidays,
      summary: { daysTaken: days.length, ...total, percent: pct(total.present, total.absent) },
      students: roster.map((r) => {
        const p = per.get(r.studentId)!;
        return { ...r, ...p, percent: pct(p.present, p.absent) };
      }),
    };
  }

  /**
   * Each month of the section's academic year up to today (India): days with a daily sheet and the
   * present percentage of the students now on the roster.
   */
  async months(tenant: TenantContext, sectionId: string) {
    const { roster, from, to } = await this.yearScope(tenant, sectionId);
    const rows = await this.dailyMarks(tenant, sectionId, from, to);
    const onRoster = new Set(roster.map((r) => r.studentId));
    const byMonth = new Map<string, { daysTaken: number; present: number; absent: number }>();
    for (const m of monthsBetween(from, to)) {
      byMonth.set(m, { daysTaken: 0, present: 0, absent: 0 });
    }
    for (const r of rows) {
      const t = byMonth.get(fromDbDate(r.date).slice(0, 7));
      if (!t) continue;
      t.daysTaken++;
      for (const m of r.marks) {
        if (!onRoster.has(m.studentId)) continue;
        if (m.status === 'present') t.present++;
        else t.absent++;
      }
    }
    return {
      sectionId,
      from,
      to,
      today: todayInIndia(),
      months: [...byMonth].map(([month, t]) => ({
        month,
        ...t,
        percent: percentOf(t.present, t.absent),
      })),
    };
  }

  /**
   * One student on the section's roster: present and absent days and the percentage for each
   * month of the academic year so far, and overall. With `month`, also that month's days
   * (present or absent) and the student holidays in it.
   */
  async studentHistory(
    tenant: TenantContext,
    sectionId: string,
    studentId: string,
    month?: string,
  ) {
    const { roster, from, to } = await this.yearScope(tenant, sectionId);
    const student = roster.find((r) => r.studentId === studentId);
    if (!student) {
      throw err(
        HttpStatus.NOT_FOUND,
        'student_not_in_section',
        'Student not found in this section',
      );
    }
    const rows = await this.dailyMarks(tenant, sectionId, from, to, studentId);
    const byMonth = new Map<string, { present: number; absent: number }>();
    for (const m of monthsBetween(from, to)) byMonth.set(m, { present: 0, absent: 0 });
    const days: { date: string; status: string }[] = [];
    for (const r of rows) {
      const mark = r.marks[0];
      if (!mark) continue;
      const date = fromDbDate(r.date);
      const t = byMonth.get(date.slice(0, 7));
      if (t) {
        if (mark.status === 'present') t.present++;
        else t.absent++;
      }
      if (month && date.startsWith(month)) days.push({ date, status: mark.status });
    }
    const all = [...byMonth.values()].reduce(
      (s, t) => ({ present: s.present + t.present, absent: s.absent + t.absent }),
      { present: 0, absent: 0 },
    );
    let detail = null;
    if (month) {
      const mFrom = `${month}-01`;
      const last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
      const mTo = `${month}-${String(last).padStart(2, '0')}`;
      const events = await this.calendar.list(tenant, mFrom, mTo);
      const present = days.filter((d) => d.status === 'present').length;
      detail = {
        month,
        days,
        present,
        absent: days.length - present,
        percent: percentOf(present, days.length - present),
        holidays: events.items
          .filter((e) => e.holiday && (e.audience === 'whole_school' || e.audience === 'students'))
          .map((e) => ({ name: e.name, startsOn: e.startsOn, endsOn: e.endsOn })),
      };
    }
    return {
      sectionId,
      today: todayInIndia(),
      student,
      months: [...byMonth].map(([m, t]) => ({
        month: m,
        ...t,
        percent: percentOf(t.present, t.absent),
      })),
      overall: { ...all, percent: percentOf(all.present, all.absent) },
      month: detail,
    };
  }

  /**
   * The signed-in student's own daily attendance for their academic year so far: every marked day,
   * the student holidays, and present percentage per month and overall. Empty when the caller is
   * not an enrolled student of this school.
   */
  async own(tenant: TenantContext) {
    const { sectionId } = await this.students.studentSectionOf(tenant.schoolId, tenant.userId);
    const studentId = await this.students.studentIdOf(tenant.schoolId, tenant.userId);
    if (!sectionId || !studentId) {
      return {
        enrolled: false,
        today: todayInIndia(),
        days: [],
        holidays: [],
        months: [],
        overall: null,
      };
    }
    const { from, to } = await this.yearScope(tenant, sectionId);
    const history = await this.studentHistory(tenant, sectionId, studentId);
    const [rows, events] = await Promise.all([
      this.dailyMarks(tenant, sectionId, from, to, studentId),
      this.calendar.list(tenant, from, to),
    ]);
    return {
      enrolled: true,
      today: history.today,
      from,
      to,
      days: rows.flatMap((r) =>
        r.marks[0] ? [{ date: fromDbDate(r.date), status: r.marks[0].status }] : [],
      ),
      holidays: events.items
        .filter((e) => e.holiday && (e.audience === 'whole_school' || e.audience === 'students'))
        .map((e) => ({ name: e.name, startsOn: e.startsOn, endsOn: e.endsOn })),
      months: history.months,
      overall: history.overall,
    };
  }

  async saveDaily(tenant: TenantContext, dto: SaveDailyDto) {
    const substitutionId = await this.substituteFor(tenant, dto.sectionId, dto.date);
    const correction = substitutionId
      ? false
      : await this.checkWrite(tenant, dto.sectionId, dto.date, null);
    const roster = await this.roster(tenant, dto.sectionId);
    const reason = reasonFor(correction, dto.reason);
    const marks = checkMarks(dto.marks, roster);
    const row = await this.write(tenant, async (tx) => {
      const existing = await tx.attendanceRegister.findFirst({
        where: { sectionId: dto.sectionId, date: toDbDate(dto.date), kind: 'daily' },
        select: { id: true, takenBy: true },
      });
      if (substitutionId && existing && existing.takenBy !== tenant.userId) {
        throw err(
          HttpStatus.CONFLICT,
          'already_marked',
          'Attendance of this class is already marked today',
        );
      }
      const id =
        existing?.id ??
        (
          await tx.attendanceRegister.create({
            data: {
              schoolId: tenant.schoolId,
              sectionId: dto.sectionId,
              date: toDbDate(dto.date),
              kind: 'daily',
              takenBy: tenant.userId,
              substitutionId,
              createdBy: tenant.userId,
            },
            select: { id: true },
          })
        ).id;
      if (existing) {
        await tx.attendanceRegister.update({
          where: { id },
          data: { takenBy: tenant.userId, substitutionId, updatedBy: tenant.userId },
        });
      }
      const changes = await putMarks(tx, tenant.schoolId, id, marks);
      await this.audit.recordIn(tx, {
        action: 'attendance.daily_saved',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: id,
        metadata: {
          correction,
          substitute: !!substitutionId,
          ...counts(marks),
        },
        ...reason,
        ...changes,
      });
      return tx.attendanceRegister.findUniqueOrThrow({ where: { id }, select: REGISTER });
    });
    return this.presentOne(tenant, row);
  }

  async savePeriod(tenant: TenantContext, dto: SavePeriodDto) {
    const correction = await this.checkWrite(tenant, dto.sectionId, dto.date, dto.subjectId);
    const roster = await this.roster(tenant, dto.sectionId);
    const reason = reasonFor(correction, dto.reason);
    const marks = checkMarks(dto.marks, roster);
    const row = await this.write(tenant, async (tx) => {
      const id = await this.periodRegister(tx, tenant, dto, correction, null);
      const changes = await putMarks(tx, tenant.schoolId, id, marks);
      await this.audit.recordIn(tx, {
        action: 'attendance.period_saved',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: id,
        metadata: { correction, periodNo: dto.periodNo, ...counts(marks) },
        ...reason,
        ...changes,
      });
      return tx.attendanceRegister.findUniqueOrThrow({ where: { id }, select: REGISTER });
    });
    return this.presentOne(tenant, row);
  }

  /**
   * "Mark same attendance as class teacher": copies today's daily sheet into the period register
   * once. The copy is a snapshot; later changes on either sheet do not affect the other.
   */
  async copyFromDaily(tenant: TenantContext, dto: PeriodRefDto) {
    const correction = await this.checkWrite(tenant, dto.sectionId, dto.date, dto.subjectId);
    const roster = await this.roster(tenant, dto.sectionId);
    const reason = reasonFor(correction, dto.reason);
    const onRoster = new Set(roster.map((r) => r.studentId));
    const row = await this.write(tenant, async (tx) => {
      const daily = await tx.attendanceRegister.findFirst({
        where: { sectionId: dto.sectionId, date: toDbDate(dto.date), kind: 'daily' },
        select: { id: true, marks: { select: { studentId: true, status: true } } },
      });
      if (!daily) {
        throw err(
          HttpStatus.CONFLICT,
          'daily_not_taken',
          'The class teacher has not taken attendance for this day yet',
        );
      }
      const marks = daily.marks.filter((m) => onRoster.has(m.studentId));
      const id = await this.periodRegister(tx, tenant, dto, correction, daily.id);
      const changes = await putMarks(tx, tenant.schoolId, id, marks);
      await this.audit.recordIn(tx, {
        action: 'attendance.period_copied',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: id,
        metadata: { correction, periodNo: dto.periodNo, ...counts(marks) },
        ...reason,
        ...changes,
      });
      return tx.attendanceRegister.findUniqueOrThrow({ where: { id }, select: REGISTER });
    });
    return this.presentOne(tenant, row);
  }

  /**
   * Reset: deletes one student's mark from a daily sheet (or a period sheet), so the student is
   * unmarked for that day or period. Who may: as for saving that sheet (teachers the same day, a
   * substitute their covered daily sheet, attendance.manage later with a reason). Audited with the
   * old status.
   */
  async resetMark(tenant: TenantContext, dto: ResetMarkDto) {
    const period = dto.periodNo !== undefined;
    if (period !== (dto.subjectId !== undefined)) {
      throw err(
        HttpStatus.BAD_REQUEST,
        'bad_period',
        'Give both periodNo and subjectId for a period sheet, or neither for the daily sheet',
      );
    }
    const substitutionId = period
      ? null
      : await this.substituteFor(tenant, dto.sectionId, dto.date);
    const correction = substitutionId
      ? false
      : await this.checkWrite(tenant, dto.sectionId, dto.date, dto.subjectId ?? null);
    await this.roster(tenant, dto.sectionId);
    const reason = reasonFor(correction, dto.reason);
    const row = await this.write(tenant, async (tx) => {
      const register = await tx.attendanceRegister.findFirst({
        where: {
          sectionId: dto.sectionId,
          date: toDbDate(dto.date),
          ...(period
            ? { kind: 'period', periodNo: dto.periodNo, subjectId: dto.subjectId }
            : { kind: 'daily' }),
        },
        select: { id: true, takenBy: true },
      });
      if (substitutionId && register && register.takenBy !== tenant.userId) {
        throw err(
          HttpStatus.CONFLICT,
          'already_marked',
          'Attendance of this class is already marked today',
        );
      }
      const mark = register
        ? await tx.attendanceMark.findFirst({
            where: { registerId: register.id, studentId: dto.studentId },
            select: { id: true, status: true },
          })
        : null;
      if (!register || !mark) {
        throw err(HttpStatus.NOT_FOUND, 'not_marked', 'This student has no mark to reset');
      }
      await tx.attendanceMark.delete({ where: { id: mark.id } });
      await tx.attendanceRegister.update({
        where: { id: register.id },
        data: { updatedBy: tenant.userId },
      });
      await this.audit.recordIn(tx, {
        action: 'attendance.mark_reset',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: register.id,
        metadata: { correction, ...(period ? { periodNo: dto.periodNo! } : {}) },
        ...reason,
        oldValue: { [dto.studentId]: mark.status },
        newValue: { [dto.studentId]: null },
      });
      return tx.attendanceRegister.findUniqueOrThrow({
        where: { id: register.id },
        select: REGISTER,
      });
    });
    return this.presentOne(tenant, row);
  }

  /** Creates or updates the period register; returns its id. copiedFromId set = a copy. */
  private async periodRegister(
    tx: Tx,
    tenant: TenantContext,
    dto: PeriodRefDto,
    correction: boolean,
    copiedFromId: string | null,
  ): Promise<string> {
    const existing = await tx.attendanceRegister.findFirst({
      where: {
        sectionId: dto.sectionId,
        date: toDbDate(dto.date),
        kind: 'period',
        periodNo: dto.periodNo,
      },
      select: { id: true, subjectId: true },
    });
    if (existing && existing.subjectId !== dto.subjectId && !correction) {
      throw err(
        HttpStatus.CONFLICT,
        'period_taken',
        'Attendance for this period was already taken for another subject',
      );
    }
    const source = copiedFromId ? ('copied_from_daily' as const) : undefined;
    if (existing) {
      await tx.attendanceRegister.update({
        where: { id: existing.id },
        data: {
          subjectId: dto.subjectId,
          takenBy: tenant.userId,
          updatedBy: tenant.userId,
          ...(source && { source, copiedFromId }),
        },
      });
      return existing.id;
    }
    const created = await tx.attendanceRegister.create({
      data: {
        schoolId: tenant.schoolId,
        sectionId: dto.sectionId,
        date: toDbDate(dto.date),
        kind: 'period',
        periodNo: dto.periodNo,
        subjectId: dto.subjectId,
        source: source ?? 'manual',
        copiedFromId,
        takenBy: tenant.userId,
        createdBy: tenant.userId,
      },
      select: { id: true },
    });
    return created.id;
  }

  /**
   * Who may write. Returns true for a correction by a member with attendance.manage, false for a
   * teacher's own same-day sheet; throws otherwise. subjectId null = the daily sheet.
   */
  /**
   * The substitution that lets the signed-in teacher take this daily sheet: they cover the
   * section's first period today and are not its class teacher. Null otherwise (the normal rules
   * then apply).
   */
  private async substituteFor(
    tenant: TenantContext,
    sectionId: string,
    date: string,
  ): Promise<string | null> {
    if (date !== todayInIndia()) return null;
    const cover = (await this.leave.coverOf(tenant.schoolId, tenant.userId, date)).find(
      (c) => c.sectionId === sectionId && c.periodNo === ATTENDANCE_PERIOD,
    );
    if (!cover) return null;
    const t = await this.assignments.teachingOf(tenant.schoolId, tenant.userId);
    if (t.classTeacherSectionId === sectionId) return null;
    const holiday = await this.calendar.studentHolidayOn(tenant.schoolId, date);
    if (holiday) {
      throw err(HttpStatus.CONFLICT, 'holiday', `No attendance on a holiday (${holiday})`);
    }
    return cover.id;
  }

  private async checkWrite(
    tenant: TenantContext,
    sectionId: string,
    date: string,
    subjectId: string | null,
  ): Promise<boolean> {
    const today = todayInIndia();
    if (date > today) {
      throw err(
        HttpStatus.BAD_REQUEST,
        'future_date',
        'Attendance cannot be taken for a future day',
      );
    }
    const holiday = await this.calendar.studentHolidayOn(tenant.schoolId, date);
    if (holiday) {
      throw err(HttpStatus.CONFLICT, 'holiday', `No attendance on a holiday (${holiday})`);
    }
    const t = await this.assignments.teachingOf(tenant.schoolId, tenant.userId);
    const classTeacher = t.classTeacherSectionId === sectionId;
    const allowed =
      subjectId === null
        ? classTeacher
        : classTeacher ||
          t.subjects.some((s) => s.sectionId === sectionId && s.subjectId === subjectId);
    if (allowed && date === today) {
      return false;
    }
    // Afterwards (or on a sheet they do not teach) only attendance.manage corrects, with a reason
    // (user decision 2026-12-09; teachers no longer correct past days).
    const manage = await this.tenancy.checkAccess(
      tenant.schoolId,
      tenant.userId,
      'attendance.manage',
    );
    if (manage === 'allowed') {
      return true;
    }
    if (!allowed) {
      throw err(
        HttpStatus.FORBIDDEN,
        subjectId === null ? 'not_class_teacher' : 'not_subject_teacher',
        subjectId === null
          ? 'Only the class teacher takes the daily attendance of this section'
          : 'You do not teach this subject in this section',
      );
    }
    throw err(
      HttpStatus.FORBIDDEN,
      'day_closed',
      'Attendance can be changed only on the same day; ask the Admin for a correction',
    );
  }

  /** The roster and the section's academic year from its start to today (or the year's end). */
  private async yearScope(tenant: TenantContext, sectionId: string) {
    const roster = await this.roster(tenant, sectionId);
    const year = await this.academics.sectionYear(tenant.schoolId, sectionId);
    if (!year) {
      throw err(HttpStatus.NOT_FOUND, 'section_not_found', 'Section not found');
    }
    const today = todayInIndia();
    const to = year.endsOn < today ? year.endsOn : today;
    return { roster, from: year.startsOn, to: to < year.startsOn ? year.startsOn : to };
  }

  /** Daily sheets of a section between two dates with their marks (one student's only, if given). */
  private dailyMarks(
    tenant: TenantContext,
    sectionId: string,
    from: string,
    to: string,
    studentId?: string,
  ) {
    return withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.attendanceRegister.findMany({
        where: { sectionId, kind: 'daily', date: { gte: toDbDate(from), lte: toDbDate(to) } },
        orderBy: { date: 'asc' },
        select: {
          date: true,
          marks: {
            where: studentId ? { studentId } : undefined,
            select: { studentId: true, status: true },
          },
        },
      }),
    );
  }

  private async roster(tenant: TenantContext, sectionId: string) {
    const roster = await this.students.roster(tenant.schoolId, sectionId);
    if (!roster) {
      throw err(HttpStatus.NOT_FOUND, 'section_not_found', 'Section not found');
    }
    return roster;
  }

  /** Runs a write; two first saves of the same sheet at once end in one 409 instead of a 500. */
  private async write<T>(tenant: TenantContext, fn: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await withSchoolContext(this.prisma, tenant.schoolId, fn);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw err(HttpStatus.CONFLICT, 'attendance_busy', 'This sheet was just saved; try again');
      }
      throw e;
    }
  }

  private async presentOne(tenant: TenantContext, row: RegisterRow) {
    const subjects = await this.academics.subjectLabels(
      tenant.schoolId,
      row.subjectId ? [row.subjectId] : [],
    );
    return present(row, subjects);
  }
}

/** Every roster student exactly once, nobody else. */
function checkMarks(
  marks: MarkDto[],
  roster: { studentId: string }[],
): { studentId: string; status: 'present' | 'absent' }[] {
  const onRoster = new Set(roster.map((r) => r.studentId));
  const seen = new Set<string>();
  for (const m of marks) {
    if (!onRoster.has(m.studentId)) {
      throw err(
        HttpStatus.BAD_REQUEST,
        'student_not_in_section',
        'A student is not in this section',
      );
    }
    if (seen.has(m.studentId)) {
      throw err(HttpStatus.BAD_REQUEST, 'duplicate_student', 'A student is marked twice');
    }
    seen.add(m.studentId);
  }
  if (seen.size !== onRoster.size) {
    throw err(HttpStatus.BAD_REQUEST, 'marks_incomplete', 'Mark every student of the section');
  }
  return marks;
}

/** A correction needs a reason; returns it for the audit metadata. */
function reasonFor(correction: boolean, reason: string | undefined): { reason?: string } {
  if (!correction) return {};
  const why = reason?.trim();
  if (!why) {
    throw err(HttpStatus.BAD_REQUEST, 'reason_required', 'Give a reason for this correction');
  }
  return { reason: why };
}

/** Writes the sheet's marks; returns the changed students' old and new status (by student id) for the audit. */
async function putMarks(
  tx: Tx,
  schoolId: string,
  registerId: string,
  marks: { studentId: string; status: 'present' | 'absent' }[],
): Promise<{ oldValue: Record<string, string | null>; newValue: Record<string, string> }> {
  const before = new Map(
    (
      await tx.attendanceMark.findMany({
        where: { registerId },
        select: { studentId: true, status: true },
      })
    ).map((m) => [m.studentId, m.status as string]),
  );
  // One statement for the whole sheet; a mark whose status is unchanged is not rewritten, so a
  // retried save changes nothing.
  if (marks.length) {
    await tx.$executeRaw`
      INSERT INTO attendance_marks (id, school_id, register_id, student_id, status, updated_at)
      SELECT m.id, ${schoolId}::uuid, ${registerId}::uuid, m.student_id,
             m.status::attendance_status, now()
        FROM unnest(
          ${marks.map(() => uuidv7())}::uuid[],
          ${marks.map((m) => m.studentId)}::uuid[],
          ${marks.map((m) => m.status)}::text[]
        ) AS m(id, student_id, status)
      ON CONFLICT (school_id, register_id, student_id)
      DO UPDATE SET status = EXCLUDED.status, updated_at = now()
        WHERE attendance_marks.status IS DISTINCT FROM EXCLUDED.status`;
  }
  const changed = marks.filter((m) => before.get(m.studentId) !== m.status);
  return {
    oldValue: Object.fromEntries(
      changed.map((m) => [m.studentId, before.get(m.studentId) ?? null]),
    ),
    newValue: Object.fromEntries(changed.map((m) => [m.studentId, m.status])),
  };
}

function counts(marks: { status: string }[]) {
  const present = marks.filter((m) => m.status === 'present').length;
  return { present, absent: marks.length - present };
}

function present(row: RegisterRow, subjects: Map<string, string>) {
  return {
    id: row.id,
    kind: row.kind,
    date: fromDbDate(row.date),
    periodNo: row.periodNo,
    subject: row.subjectId
      ? { id: row.subjectId, name: subjects.get(row.subjectId) ?? null }
      : null,
    source: row.source,
    copiedFromId: row.copiedFromId,
    takenBy: row.takenBy,
    bySubstitute: !!row.substitutionId,
    updatedAt: row.updatedAt.toISOString(),
    marks: row.marks,
    ...counts(row.marks),
  };
}

/** Present percentage with one decimal, or null when nothing was marked. */
function percentOf(present: number, absent: number) {
  return present + absent ? Math.round((present * 1000) / (present + absent)) / 10 : null;
}

/** Every month (YYYY-MM) from one date's month to another's, inclusive. */
function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  let y = +from.slice(0, 4);
  let m = +from.slice(5, 7);
  const end = to.slice(0, 7);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (key > end) break;
    out.push(key);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}
