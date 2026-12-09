import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { fromDbDate, todayInIndia, toDbDate } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StudentsService } from '../students/students.service.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { TimetableService } from '../timetable/timetable.service.js';
import type { CreateHomeworkDto, SaveRecordsDto } from './homework.dto.js';

const ROW = {
  id: true,
  sectionId: true,
  subjectId: true,
  title: true,
  details: true,
  dueDate: true,
  maxMarks: true,
  createdAt: true,
  createdBy: true,
} as const;

const fail = (status: HttpStatus, code: string, message: string) =>
  new ApiException(status, code, message);
const bad = (code: string, message: string) => fail(HttpStatus.BAD_REQUEST, code, message);

/**
 * Assignments (`homework`, `homework_records`, owned by this module). A teacher gives work only to
 * a class and subject the timetable gives them, and only its author records who did it. A student
 * reads only the work of their own section.
 */
@Injectable()
export class HomeworkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly academics: AcademicsService,
    private readonly students: StudentsService,
    private readonly timetable: TimetableService,
    private readonly notifications: NotificationsService,
    private readonly tenancy: TenancyService,
  ) {}

  /** The classes and subjects the teacher may give work to. */
  async targets(tenant: TenantContext) {
    const pairs = await this.timetable.pairsOf(tenant);
    const [sections, subjects] = await this.labels(tenant.schoolId, pairs);
    const items = await Promise.all(
      pairs.map(async (p) => {
        const label = sections.get(p.sectionId);
        return {
          ...p,
          className: label?.className ?? '',
          sectionName: label?.name ?? '',
          subjectName: subjects.get(p.subjectId) ?? '',
          students: (await this.students.roster(tenant.schoolId, p.sectionId))?.length ?? 0,
          grade: label?.grade ?? 0,
        };
      }),
    );
    items.sort(
      (a, b) =>
        a.grade - b.grade ||
        a.sectionName.localeCompare(b.sectionName) ||
        a.subjectName.localeCompare(b.subjectName),
    );
    return { items };
  }

  /** A teacher sees their own assignments; Admin, VP and Principal see the school's. */
  async list(tenant: TenantContext) {
    const author = (await this.isTeacher(tenant)) ? { createdBy: tenant.userId } : {};
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.homework.findMany({
        where: author,
        orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
        take: 100,
        select: { ...ROW, _count: { select: { records: { where: { done: true } } } } },
      }),
    );
    const [sections, subjects] = await this.labels(tenant.schoolId, rows);
    const sizes = new Map<string, number>();
    for (const sectionId of new Set(rows.map((r) => r.sectionId))) {
      const roster = await this.students.roster(tenant.schoolId, sectionId);
      sizes.set(sectionId, roster?.length ?? 0);
    }
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        sectionLabel: short(sections.get(r.sectionId)),
        subjectName: subjects.get(r.subjectId) ?? '',
        dueDate: fromDbDate(r.dueDate),
        maxMarks: r.maxMarks,
        done: r._count.records,
        students: sizes.get(r.sectionId) ?? 0,
      })),
    };
  }

  async create(tenant: TenantContext, dto: CreateHomeworkDto) {
    const title = dto.title.trim();
    if (!title) throw bad('bad_title', 'Write a title');
    if (dto.dueDate < todayInIndia()) throw bad('past_date', 'The due date has passed');
    const pairs = await this.timetable.pairsOf(tenant);
    if (!pairs.some((p) => p.sectionId === dto.sectionId && p.subjectId === dto.subjectId)) {
      throw fail(HttpStatus.FORBIDDEN, 'not_your_class', 'You do not teach this subject here');
    }
    const [sections, subjects] = await this.labels(tenant.schoolId, [dto]);
    const to = await this.students.userIdsOfSection(tenant.schoolId, dto.sectionId);
    const id = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const row = await tx.homework.create({
        data: {
          schoolId: tenant.schoolId,
          sectionId: dto.sectionId,
          subjectId: dto.subjectId,
          title,
          details: dto.details?.trim() || null,
          dueDate: toDbDate(dto.dueDate),
          maxMarks: dto.maxMarks ?? null,
          createdBy: tenant.userId,
        },
        select: { id: true },
      });
      await this.notifications.notifyIn(tx, tenant, to, {
        kind: 'homework.assigned',
        title: 'New assignment',
        body: `${subjects.get(dto.subjectId) ?? ''}: ${title}`,
        data: { homeworkId: row.id },
      });
      await this.audit.recordIn(tx, {
        action: 'homework.created',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'homework',
        targetId: row.id,
        metadata: { section: short(sections.get(dto.sectionId)), students: to.length },
      });
      return row.id;
    });
    return this.get(tenant, id);
  }

  async get(tenant: TenantContext, homeworkId: string) {
    const row = await this.row(tenant, homeworkId);
    const own = row.createdBy === tenant.userId;
    if (!own && (await this.isTeacher(tenant))) {
      throw fail(HttpStatus.NOT_FOUND, 'not_found', 'Assignment not found');
    }
    const [sections, subjects] = await this.labels(tenant.schoolId, [row]);
    const roster = (await this.students.roster(tenant.schoolId, row.sectionId)) ?? [];
    const by = new Map(row.records.map((r) => [r.studentId, r]));
    return {
      id: row.id,
      title: row.title,
      details: row.details,
      sectionLabel: short(sections.get(row.sectionId)),
      subjectName: subjects.get(row.subjectId) ?? '',
      dueDate: fromDbDate(row.dueDate),
      maxMarks: row.maxMarks,
      canRecord: own,
      students: roster.map((s) => ({
        studentId: s.studentId,
        fullName: s.fullName,
        rollNumber: s.rollNumber,
        done: by.get(s.studentId)?.done ?? false,
        marks: by.get(s.studentId)?.marks ?? null,
      })),
    };
  }

  async record(tenant: TenantContext, homeworkId: string, dto: SaveRecordsDto) {
    const row = await this.row(tenant, homeworkId);
    if (row.createdBy !== tenant.userId) {
      throw fail(HttpStatus.NOT_FOUND, 'not_found', 'Assignment not found');
    }
    const roster = (await this.students.roster(tenant.schoolId, row.sectionId)) ?? [];
    const inClass = new Set(roster.map((s) => s.studentId));
    const seen = new Set<string>();
    for (const r of dto.records) {
      if (!inClass.has(r.studentId) || seen.has(r.studentId)) {
        throw bad('bad_student', 'A student is not in this class or is listed twice');
      }
      seen.add(r.studentId);
      if (r.marks != null) {
        if (row.maxMarks == null) throw bad('no_marks', 'This assignment has no marks');
        if (r.marks > row.maxMarks) {
          throw bad('marks_over_max', `Marks cannot be more than ${row.maxMarks}`);
        }
      }
    }
    await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      for (const r of dto.records) {
        const value = { done: r.done, marks: r.marks ?? null };
        const key = { schoolId: tenant.schoolId, homeworkId, studentId: r.studentId };
        await tx.homeworkRecord.upsert({
          where: { schoolId_homeworkId_studentId: key },
          create: { ...key, ...value, createdBy: tenant.userId },
          update: value,
        });
      }
      await this.audit.recordIn(tx, {
        action: 'homework.recorded',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'homework',
        targetId: homeworkId,
        metadata: { students: dto.records.length },
      });
    });
    return this.get(tenant, homeworkId);
  }

  /** The signed-in student's assignments: their section's work and what was recorded for them. */
  async mine(tenant: TenantContext) {
    const { sectionId } = await this.students.studentSectionOf(tenant.schoolId, tenant.userId);
    const studentId = await this.students.studentIdOf(tenant.schoolId, tenant.userId);
    if (!sectionId || !studentId) return { items: [] };
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.homework.findMany({
        where: { sectionId },
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
        take: 200,
        select: {
          ...ROW,
          records: {
            where: { studentId },
            select: { done: true, marks: true, updatedAt: true, studentDoneAt: true },
          },
        },
      }),
    );
    const [, subjects] = await this.labels(tenant.schoolId, rows);
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        details: r.details,
        subjectName: subjects.get(r.subjectId) ?? '',
        assignedOn: todayInIndia(r.createdAt),
        dueDate: fromDbDate(r.dueDate),
        maxMarks: r.maxMarks,
        done: r.records[0]?.done ?? false,
        doneOn: r.records[0]?.done ? todayInIndia(r.records[0].updatedAt) : null,
        marks: r.records[0]?.marks ?? null,
        /** The student's own "done" from the Student App (the teacher's tick is `done`). */
        markedDoneOn: r.records[0]?.studentDoneAt ? todayInIndia(r.records[0].studentDoneAt) : null,
      })),
    };
  }

  /**
   * The signed-in student marks one of their section's assignments done. Kept apart from the
   * teacher's tick and marks; marking it again keeps the first time.
   */
  async markOwnDone(tenant: TenantContext, homeworkId: string) {
    const { sectionId } = await this.students.studentSectionOf(tenant.schoolId, tenant.userId);
    const studentId = await this.students.studentIdOf(tenant.schoolId, tenant.userId);
    await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const hw = await tx.homework.findUnique({
        where: { id: homeworkId },
        select: { sectionId: true },
      });
      // Someone else's class reads as not found, like an assignment that does not exist.
      if (!hw || !sectionId || !studentId || hw.sectionId !== sectionId) {
        throw fail(HttpStatus.NOT_FOUND, 'not_found', 'Assignment not found');
      }
      const key = { schoolId: tenant.schoolId, homeworkId, studentId };
      await tx.homeworkRecord.upsert({
        where: { schoolId_homeworkId_studentId: key },
        create: { ...key, studentDoneAt: new Date(), createdBy: tenant.userId },
        update: {},
      });
      await tx.homeworkRecord.updateMany({
        where: { ...key, studentDoneAt: null },
        data: { studentDoneAt: new Date() },
      });
    });
    return { homeworkId, done: true };
  }

  /** Holds homework.manage: sees only their own work. Others with homework.read see all. */
  private async isTeacher(tenant: TenantContext) {
    const access = await this.tenancy.checkAccess(
      tenant.schoolId,
      tenant.userId,
      'homework.manage',
    );
    return access === 'allowed';
  }

  private async row(tenant: TenantContext, homeworkId: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.homework.findUnique({
        where: { id: homeworkId },
        select: { ...ROW, records: { select: { studentId: true, done: true, marks: true } } },
      }),
    );
    if (!row) throw fail(HttpStatus.NOT_FOUND, 'not_found', 'Assignment not found');
    return row;
  }

  private labels(schoolId: string, rows: { sectionId: string; subjectId: string }[]) {
    return Promise.all([
      this.academics.sectionLabels(
        schoolId,
        rows.map((r) => r.sectionId),
      ),
      this.academics.subjectLabels(
        schoolId,
        rows.map((r) => r.subjectId),
      ),
    ]);
  }
}

const short = (s?: { className: string; name: string }) =>
  s ? `${s.className.replace(/^Class\s+/i, '')}-${s.name}` : '';
