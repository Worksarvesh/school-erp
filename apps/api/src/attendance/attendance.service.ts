import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { Prisma } from '../generated/prisma/client.js';
import { AssignmentsService } from '../staff/assignments.service.js';
import { StudentsService } from '../students/students.service.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type { MarkDto, PeriodRefDto, SaveDailyDto, SavePeriodDto } from './attendance.dto.js';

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
  updatedAt: true,
  marks: { select: { studentId: true, status: true } },
} as const;

type RegisterRow = Prisma.AttendanceRegisterGetPayload<{ select: typeof REGISTER }>;

const err = (status: HttpStatus, code: string, message: string) =>
  new ApiException(status, code, message);

/**
 * Attendance registers (`attendance_registers`, `attendance_marks`, owned by this module).
 * Daily: the section's class teacher. Period: the section's subject teacher for that subject, or
 * its class teacher. Teachers save only today's sheets; members with attendance.manage (Admin)
 * correct any past day. Saving replaces the whole sheet, so a retried request changes nothing.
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
    return {
      sectionId,
      date,
      roster,
      daily: daily ? present(daily, subjects) : null,
      periods: rows.filter((r) => r.kind === 'period').map((r) => present(r, subjects)),
    };
  }

  async saveDaily(tenant: TenantContext, dto: SaveDailyDto) {
    const correction = await this.checkWrite(tenant, dto.sectionId, dto.date, null);
    const roster = await this.roster(tenant, dto.sectionId);
    const marks = checkMarks(dto.marks, roster);
    const row = await this.write(tenant, async (tx) => {
      const existing = await tx.attendanceRegister.findFirst({
        where: { sectionId: dto.sectionId, date: toDbDate(dto.date), kind: 'daily' },
        select: { id: true },
      });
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
              createdBy: tenant.userId,
            },
            select: { id: true },
          })
        ).id;
      if (existing) {
        await tx.attendanceRegister.update({
          where: { id },
          data: { takenBy: tenant.userId, updatedBy: tenant.userId },
        });
      }
      await putMarks(tx, tenant.schoolId, id, marks);
      await this.audit.recordIn(tx, {
        action: 'attendance.daily_saved',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: id,
        metadata: { correction, ...counts(marks) },
      });
      return tx.attendanceRegister.findUniqueOrThrow({ where: { id }, select: REGISTER });
    });
    return this.presentOne(tenant, row);
  }

  async savePeriod(tenant: TenantContext, dto: SavePeriodDto) {
    const correction = await this.checkWrite(tenant, dto.sectionId, dto.date, dto.subjectId);
    const roster = await this.roster(tenant, dto.sectionId);
    const marks = checkMarks(dto.marks, roster);
    const row = await this.write(tenant, async (tx) => {
      const id = await this.periodRegister(tx, tenant, dto, correction, null);
      await putMarks(tx, tenant.schoolId, id, marks);
      await this.audit.recordIn(tx, {
        action: 'attendance.period_saved',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: id,
        metadata: { correction, periodNo: dto.periodNo, ...counts(marks) },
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
      await putMarks(tx, tenant.schoolId, id, marks);
      await this.audit.recordIn(tx, {
        action: 'attendance.period_copied',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'attendance_register',
        targetId: id,
        metadata: { correction, periodNo: dto.periodNo, ...counts(marks) },
      });
      return tx.attendanceRegister.findUniqueOrThrow({ where: { id }, select: REGISTER });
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
    throw err(HttpStatus.FORBIDDEN, 'day_closed', 'Attendance can be changed only on the same day');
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

async function putMarks(
  tx: Tx,
  schoolId: string,
  registerId: string,
  marks: { studentId: string; status: 'present' | 'absent' }[],
) {
  for (const m of marks) {
    await tx.attendanceMark.upsert({
      where: { schoolId_registerId_studentId: { schoolId, registerId, studentId: m.studentId } },
      create: { schoolId, registerId, studentId: m.studentId, status: m.status },
      update: { status: m.status },
    });
  }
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
    updatedAt: row.updatedAt.toISOString(),
    marks: row.marks,
    ...counts(row.marks),
  };
}
