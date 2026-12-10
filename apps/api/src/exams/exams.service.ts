import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { dbCall } from '../common/db-errors.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { StudentsService } from '../students/students.service.js';
import type { PermissionKey } from '../tenancy/permissions.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { TimetableService } from '../timetable/timetable.service.js';
import type { CreateExamDto, SaveSheetDto, SheetQuery } from './exams.dto.js';

const EXAM = {
  id: true,
  name: true,
  maxMarks: true,
  passMarks: true,
  resultsPublishedAt: true,
} as const;

const fail = (status: HttpStatus, code: string, message: string) =>
  new ApiException(status, code, message);
const bad = (code: string, message: string) => fail(HttpStatus.BAD_REQUEST, code, message);

const shown = (e?: { marks?: number | null; absent: boolean }) =>
  e?.absent ? 'absent' : (e?.marks ?? null);

/**
 * Exams and their marks (`exams`, `mark_sheets`, `mark_entries`, owned by this module). A teacher
 * enters marks only for a class and subject the timetable gives them; a submitted sheet is final
 * and only `marks.correct` changes it.
 */
@Injectable()
export class ExamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly academics: AcademicsService,
    private readonly students: StudentsService,
    private readonly tenancy: TenancyService,
    private readonly timetable: TimetableService,
  ) {}

  async list(tenant: TenantContext) {
    const year = await this.academics.activeYear(tenant.schoolId);
    if (!year) return { items: [] };
    const items = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.exam.findMany({
        where: { academicYearId: year.id },
        orderBy: { createdAt: 'asc' },
        select: EXAM,
      }),
    );
    return { items };
  }

  async create(tenant: TenantContext, dto: CreateExamDto) {
    if (dto.passMarks > dto.maxMarks) {
      throw bad('bad_pass_marks', 'Passing marks cannot be more than the maximum');
    }
    const name = dto.name.trim();
    if (!name) throw bad('bad_name', 'Write the exam name');
    const year = await this.academics.activeYear(tenant.schoolId);
    if (!year) throw fail(HttpStatus.CONFLICT, 'no_active_year', 'Activate an academic year first');
    return dbCall(() =>
      withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
        const exam = await tx.exam.create({
          data: {
            schoolId: tenant.schoolId,
            academicYearId: year.id,
            name,
            maxMarks: dto.maxMarks,
            passMarks: dto.passMarks,
            createdBy: tenant.userId,
          },
          select: EXAM,
        });
        await this.audit.recordIn(tx, {
          action: 'exam.created',
          schoolId: tenant.schoolId,
          actorUserId: tenant.userId,
          targetType: 'exam',
          targetId: exam.id,
          metadata: { name, maxMarks: dto.maxMarks, passMarks: dto.passMarks },
        });
        return exam;
      }),
    );
  }

  /**
   * Makes the exam's results visible to students (once; publishing again changes nothing). Students
   * see only submitted mark sheets of published exams.
   */
  async publishResults(tenant: TenantContext, examId: string) {
    await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      this.publishResultsIn(tx, tenant, examId, tenant.userId),
    );
    return this.exam(tenant, examId);
  }

  /**
   * Publishes inside the caller's transaction (direct route, or an approved results_publication
   * request); `publishedBy` is who decided. Once only; 404 for an exam not in this school.
   */
  async publishResultsIn(
    tx: Prisma.TransactionClient,
    tenant: TenantContext,
    examId: string,
    publishedBy: string,
  ): Promise<string> {
    const exam = await tx.exam.findUnique({ where: { id: examId }, select: { id: true } });
    if (!exam) throw fail(HttpStatus.NOT_FOUND, 'not_found', 'Exam not found');
    const { count } = await tx.exam.updateMany({
      where: { id: examId, resultsPublishedAt: null },
      data: { resultsPublishedAt: new Date(), resultsPublishedBy: publishedBy },
    });
    if (count) {
      await this.audit.recordIn(tx, {
        action: 'exam.results_published',
        schoolId: tenant.schoolId,
        actorUserId: publishedBy,
        targetType: 'exam',
        targetId: examId,
      });
    }
    return examId;
  }

  /**
   * The signed-in student's results: published exams of their current academic year, with their
   * own marks from submitted sheets of their section only.
   */
  async myResults(tenant: TenantContext) {
    const items = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const own = await this.students.ownEnrollment(tx, tenant.userId);
      if (!own?.enrollment) return [];
      const { studentId, enrollment } = own;
      return tx.exam.findMany({
        where: { academicYearId: enrollment.academicYearId, resultsPublishedAt: { not: null } },
        orderBy: { createdAt: 'asc' },
        select: {
          ...EXAM,
          sheets: {
            where: { sectionId: enrollment.sectionId, status: 'submitted' },
            select: {
              subjectId: true,
              entries: { where: { studentId }, select: { marks: true, absent: true } },
            },
          },
        },
      });
    });
    const subjects = await this.academics.subjectLabels(
      tenant.schoolId,
      items.flatMap((e) => e.sheets.map((s) => s.subjectId)),
    );
    return {
      items: items.map(({ sheets, resultsPublishedAt, ...exam }) => ({
        ...exam,
        publishedAt: resultsPublishedAt!.toISOString(),
        subjects: sheets
          .flatMap((s) =>
            s.entries.map((e) => ({
              subjectName: subjects.get(s.subjectId) ?? '',
              marks: e.marks,
              absent: e.absent,
            })),
          )
          .sort((a, b) => a.subjectName.localeCompare(b.subjectName)),
      })),
    };
  }

  /** The class and subject pairs the signed-in teacher may enter marks for. */
  async mine(tenant: TenantContext) {
    const pairs = await this.timetable.pairsOf(tenant);
    const [sections, subjects] = await this.labels(tenant.schoolId, pairs);
    const items = pairs
      .map((p) => ({
        ...p,
        sectionLabel: sections.get(p.sectionId) ?? '',
        subjectName: subjects.get(p.subjectId) ?? '',
      }))
      .sort(
        (a, b) =>
          a.sectionLabel.localeCompare(b.sectionLabel, 'en', { numeric: true }) ||
          a.subjectName.localeCompare(b.subjectName),
      );
    return { items };
  }

  /** Every sheet of an exam that has been started (Admin, VP, Principal). */
  async sheets(tenant: TenantContext, examId: string) {
    // A teacher also holds marks.read, but sees only their own sheets (mine + sheet).
    if (!(await this.has(tenant, 'exams.manage'))) {
      throw fail(HttpStatus.FORBIDDEN, 'forbidden', 'You cannot see every class');
    }
    await this.exam(tenant, examId);
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.markSheet.findMany({
        where: { examId },
        select: {
          sectionId: true,
          subjectId: true,
          status: true,
          _count: { select: { entries: true } },
        },
      }),
    );
    const [sections, subjects] = await this.labels(tenant.schoolId, rows);
    return {
      items: rows
        .map((r) => ({
          sectionId: r.sectionId,
          subjectId: r.subjectId,
          sectionLabel: sections.get(r.sectionId) ?? '',
          subjectName: subjects.get(r.subjectId) ?? '',
          status: r.status,
          entries: r._count.entries,
        }))
        .sort((a, b) => a.sectionLabel.localeCompare(b.sectionLabel, 'en', { numeric: true })),
    };
  }

  async sheet(tenant: TenantContext, q: SheetQuery) {
    const exam = await this.exam(tenant, q.examId);
    const own = await this.teaches(tenant, q);
    if (!own && !(await this.has(tenant, 'exams.manage'))) {
      throw fail(HttpStatus.FORBIDDEN, 'not_your_class', 'You do not teach this subject here');
    }
    const roster = await this.roster(tenant, q.sectionId);
    const row = await this.row(tenant, q);
    const byStudent = new Map(row?.entries.map((e) => [e.studentId, e]));
    const submitted = row?.status === 'submitted';
    const [sections, subjects] = await this.labels(tenant.schoolId, [q]);
    return {
      exam,
      sectionId: q.sectionId,
      subjectId: q.subjectId,
      sectionLabel: sections.get(q.sectionId) ?? '',
      subjectName: subjects.get(q.subjectId) ?? '',
      status: row?.status ?? null,
      canEdit: submitted
        ? await this.has(tenant, 'marks.correct')
        : own && (await this.has(tenant, 'marks.enter')),
      students: roster.map((s) => ({
        studentId: s.studentId,
        fullName: s.fullName,
        rollNumber: s.rollNumber,
        marks: byStudent.get(s.studentId)?.marks ?? null,
        absent: byStudent.get(s.studentId)?.absent ?? false,
      })),
    };
  }

  /** Saves a draft, submits it, or (with `marks.correct`) corrects a submitted sheet. */
  /**
   * 'enter' (PUT /marks/sheet, marks.enter): the teacher of this class and subject, until the sheet
   * is submitted. 'correct' (PUT /marks/sheet/correction, marks.correct): a submitted sheet only.
   * The route guard checks the permission.
   */
  async save(tenant: TenantContext, dto: SaveSheetDto, mode: 'enter' | 'correct') {
    const exam = await this.exam(tenant, dto.examId);
    const row = await this.row(tenant, dto);
    const correcting = mode === 'correct';
    if (correcting) {
      if (row?.status !== 'submitted') {
        throw fail(
          HttpStatus.CONFLICT,
          'not_submitted',
          'Only submitted marks are corrected; the teacher enters the rest',
        );
      }
    } else if (row?.status === 'submitted') {
      throw fail(
        HttpStatus.CONFLICT,
        'already_submitted',
        'These marks are submitted; ask the Admin for a correction',
      );
    } else if (!(await this.teaches(tenant, dto))) {
      throw fail(HttpStatus.FORBIDDEN, 'not_your_class', 'You do not teach this subject here');
    }
    const roster = await this.roster(tenant, dto.sectionId);
    const inClass = new Set(roster.map((s) => s.studentId));
    const seen = new Set<string>();
    for (const e of dto.entries) {
      if (!inClass.has(e.studentId) || seen.has(e.studentId)) {
        throw bad('bad_student', 'A student is not in this class or is listed twice');
      }
      seen.add(e.studentId);
      if (e.marks != null && e.marks > exam.maxMarks) {
        throw bad('marks_over_max', `Marks cannot be more than ${exam.maxMarks}`);
      }
      if (e.absent && e.marks != null) {
        throw bad('absent_with_marks', 'An absent student has no marks');
      }
    }
    const submit = correcting || dto.submit;
    if (submit) {
      const done = new Set(
        dto.entries.filter((e) => e.absent || e.marks != null).map((e) => e.studentId),
      );
      if (!roster.length || roster.some((s) => !done.has(s.studentId))) {
        throw bad('incomplete', 'Enter marks or Absent for every student');
      }
    }
    const old = new Map(row?.entries.map((e) => [e.studentId, e]));
    const changed = dto.entries.filter((e) => {
      const o = old.get(e.studentId);
      return !o || o.marks !== (e.marks ?? null) || o.absent !== e.absent;
    });
    const now = new Date();
    await dbCall(() =>
      withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
        const key = {
          schoolId: tenant.schoolId,
          examId: dto.examId,
          sectionId: dto.sectionId,
          subjectId: dto.subjectId,
        };
        const sheet = await tx.markSheet.upsert({
          where: { schoolId_examId_sectionId_subjectId: key },
          create: { ...key, createdBy: tenant.userId },
          update: { updatedAt: now },
          select: { id: true },
        });
        // Submit once: of two saves at the same time, the second finds it already submitted.
        const claimed = await tx.markSheet.updateMany({
          where: { id: sheet.id, status: correcting ? 'submitted' : 'draft' },
          data:
            submit && !correcting
              ? { status: 'submitted', submittedBy: tenant.userId, submittedAt: now }
              : { updatedAt: now },
        });
        if (!claimed.count) {
          throw fail(HttpStatus.CONFLICT, 'already_submitted', 'These marks were just submitted');
        }
        for (const e of changed) {
          const value = { marks: e.marks ?? null, absent: e.absent };
          await tx.markEntry.upsert({
            where: {
              schoolId_sheetId_studentId: {
                schoolId: tenant.schoolId,
                sheetId: sheet.id,
                studentId: e.studentId,
              },
            },
            create: {
              schoolId: tenant.schoolId,
              sheetId: sheet.id,
              studentId: e.studentId,
              ...value,
              createdBy: tenant.userId,
            },
            update: value,
          });
        }
        if (submit) {
          await this.audit.recordIn(tx, {
            action: correcting ? 'marks.corrected' : 'marks.submitted',
            schoolId: tenant.schoolId,
            actorUserId: tenant.userId,
            targetType: 'mark_sheet',
            targetId: sheet.id,
            // One key per changed student: the old and the new mark.
            ...(correcting && {
              oldValue: Object.fromEntries(
                changed.map((e) => [e.studentId, shown(old.get(e.studentId))]),
              ),
              newValue: Object.fromEntries(changed.map((e) => [e.studentId, shown(e)])),
            }),
            metadata: { examId: dto.examId, students: changed.length },
          });
        }
      }),
    );
    return this.sheet(tenant, dto);
  }

  private async has(tenant: TenantContext, key: PermissionKey) {
    const access = await this.tenancy.checkAccess(tenant.schoolId, tenant.userId, key);
    return access === 'allowed';
  }

  private async exam(tenant: TenantContext, examId: string) {
    const exam = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.exam.findUnique({ where: { id: examId }, select: EXAM }),
    );
    if (!exam) throw fail(HttpStatus.NOT_FOUND, 'not_found', 'Exam not found');
    return exam;
  }

  private row(tenant: TenantContext, q: SheetQuery) {
    return withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.markSheet.findFirst({
        where: { examId: q.examId, sectionId: q.sectionId, subjectId: q.subjectId },
        select: {
          status: true,
          entries: { select: { studentId: true, marks: true, absent: true } },
        },
      }),
    );
  }

  private async roster(tenant: TenantContext, sectionId: string) {
    const roster = await this.students.roster(tenant.schoolId, sectionId);
    if (!roster) throw fail(HttpStatus.NOT_FOUND, 'section_not_found', 'Section not found');
    return roster;
  }

  private async teaches(tenant: TenantContext, q: { sectionId: string; subjectId: string }) {
    const pairs = await this.timetable.pairsOf(tenant);
    return pairs.some((p) => p.sectionId === q.sectionId && p.subjectId === q.subjectId);
  }

  private async labels(schoolId: string, rows: { sectionId: string; subjectId: string }[]) {
    const [sections, subjects] = await Promise.all([
      this.academics.sectionLabels(
        schoolId,
        rows.map((r) => r.sectionId),
      ),
      this.academics.subjectLabels(
        schoolId,
        rows.map((r) => r.subjectId),
      ),
    ]);
    const names = new Map(
      [...sections].map(([id, s]) => [id, `${s.className.replace(/^Class\s+/i, '')}-${s.name}`]),
    );
    return [names, subjects] as const;
  }
}
