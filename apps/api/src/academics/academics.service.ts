import { HttpStatus, Injectable } from '@nestjs/common';
import { canBeSemiEnglish } from '../common/mediums.js';
import { type AuditEntry, AuditService } from '../audit/audit.service.js';
import { dbCall, mapDbError } from '../common/db-errors.js';
import { fromDbDate, fromDbTime, toDbDate, toDbTime } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type {
  AddMediumDto,
  BulkSetupClassesDto,
  CreateAcademicYearDto,
  CreateClassDto,
  CreateSectionDto,
  CreateSubjectDto,
  ListSectionsQuery,
  SaveTimingsDto,
  UpdateAcademicYearDto,
  UpdateClassDto,
  UpdateSectionDto,
  UpdateSubjectDto,
} from './academics.dto.js';

type Tx = Prisma.TransactionClient;

const notFound = (what: string) =>
  new ApiException(HttpStatus.NOT_FOUND, 'not_found', `${what} not found`);

const YEAR_SELECT = {
  id: true,
  name: true,
  startsOn: true,
  endsOn: true,
  status: true,
  createdAt: true,
} as const;

type YearRow = { startsOn: Date; endsOn: Date } & Record<string, unknown>;
const year = <T extends YearRow>(y: T) => ({
  ...y,
  startsOn: fromDbDate(y.startsOn),
  endsOn: fromDbDate(y.endsOn),
});

/**
 * Academic setup: years, timings, classes, sections, subjects and class subjects. Owns those
 * tables. Lists here are small and bounded (at most a few dozen rows per school), so they are
 * returned whole, not paginated.
 */
@Injectable()
export class AcademicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Runs `fn` in the school's context. Writes also take an open transaction (`tx`): an approved
   * setup change is applied inside the approval's transaction, so both commit or neither does.
   */
  private run<T>(tenant: TenantContext, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return withSchoolContext(this.prisma, tenant.schoolId, fn);
  }

  private runIn<T>(outer: Tx | undefined, tenant: TenantContext, fn: (tx: Tx) => Promise<T>) {
    return outer ? fn(outer) : this.run(tenant, fn);
  }

  private record(
    outer: Tx | undefined,
    tenant: TenantContext,
    action: Parameters<AuditService['record']>[0]['action'],
    targetType: string,
    targetId: string,
    newValue?: Record<string, string | number | boolean | null>,
    metadata?: AuditEntry['metadata'],
  ) {
    const entry = {
      action,
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType,
      targetId,
      newValue,
      metadata,
    };
    return outer ? this.audit.recordIn(outer, entry) : this.audit.record(entry);
  }

  /**
   * Whether the academic setup wizard is still needed: from the school's data only (an academic
   * year and at least one class), never from who asks, so a member joining a set-up school skips it.
   * Same rule as staff-web's checklist (bridge.js hydrate).
   */
  async setupStatus(tenant: TenantContext) {
    const [years, classes] = await this.run(tenant, (tx) =>
      Promise.all([tx.academicYear.count(), tx.class.count({ where: { status: 'active' } })]),
    );
    return { pending: years === 0 || classes === 0, academicYears: years, classes };
  }

  // Academic years ----------------------------------------------------------------------------------

  async listYears(tenant: TenantContext) {
    const rows = await this.run(tenant, (tx) =>
      tx.academicYear.findMany({ orderBy: { startsOn: 'desc' }, select: YEAR_SELECT }),
    );
    return { items: rows.map(year) };
  }

  async createYear(tenant: TenantContext, dto: CreateAcademicYearDto, tx?: Tx) {
    assertRange(dto.startsOn, dto.endsOn);
    const created = await dbCall(
      () =>
        this.runIn(tx, tenant, async (tx) => {
          if (dto.status === 'active') {
            await tx.academicYear.updateMany({
              where: { status: 'active' },
              data: { status: 'closed' },
            });
          }
          return tx.academicYear.create({
            data: {
              schoolId: tenant.schoolId,
              name: dto.name.trim(),
              startsOn: toDbDate(dto.startsOn),
              endsOn: toDbDate(dto.endsOn),
              status: dto.status ?? 'planned',
              createdBy: tenant.userId,
            },
            select: YEAR_SELECT,
          });
        }),
      { conflict: 'An academic year with this name already exists' },
    );
    await this.record(tx, tenant, 'academics.year_created', 'academic_year', created.id, {
      status: created.status,
    });
    return year(created);
  }

  async updateYear(tenant: TenantContext, yearId: string, dto: UpdateAcademicYearDto, tx?: Tx) {
    const updated = await dbCall(
      () =>
        this.runIn(tx, tenant, async (tx) => {
          const current = await tx.academicYear.findUnique({
            where: { id: yearId },
            select: { startsOn: true, endsOn: true },
          });
          if (!current) {
            throw notFound('Academic year');
          }
          assertRange(
            dto.startsOn ?? fromDbDate(current.startsOn),
            dto.endsOn ?? fromDbDate(current.endsOn),
          );
          if (dto.status === 'active') {
            await tx.academicYear.updateMany({
              where: { status: 'active', id: { not: yearId } },
              data: { status: 'closed' },
            });
          }
          return tx.academicYear.update({
            where: { id: yearId },
            data: {
              name: dto.name?.trim(),
              startsOn: dto.startsOn ? toDbDate(dto.startsOn) : undefined,
              endsOn: dto.endsOn ? toDbDate(dto.endsOn) : undefined,
              status: dto.status,
            },
            select: YEAR_SELECT,
          });
        }),
      { conflict: 'An academic year with this name already exists' },
    );
    await this.record(tx, tenant, 'academics.year_updated', 'academic_year', yearId, {
      status: updated.status,
    });
    return year(updated);
  }

  // Timings -----------------------------------------------------------------------------------------

  async getTimings(tenant: TenantContext, academicYearId: string) {
    const row = await this.run(tenant, (tx) =>
      tx.schoolTiming.findUnique({
        where: { schoolId_academicYearId: { schoolId: tenant.schoolId, academicYearId } },
      }),
    );
    if (!row) {
      throw notFound('Timings');
    }
    return timing(row);
  }

  async saveTimings(tenant: TenantContext, academicYearId: string, dto: SaveTimingsDto, tx?: Tx) {
    const start = minutes(dto.dayStart);
    if (start + dto.periodMinutes * dto.periodCount > minutes(dto.dayEnd)) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'periods_do_not_fit',
        'The periods do not fit between the start and end of the day',
      );
    }
    const data = {
      workingDays: [...dto.workingDays].sort((a, b) => a - b),
      dayStart: toDbTime(dto.dayStart),
      dayEnd: toDbTime(dto.dayEnd),
      periodMinutes: dto.periodMinutes,
      periodCount: dto.periodCount,
      updatedBy: tenant.userId,
    };
    const row = await dbCall(() =>
      this.runIn(tx, tenant, async (tx) => {
        const exists = await tx.academicYear.count({ where: { id: academicYearId } });
        if (!exists) {
          throw notFound('Academic year');
        }
        return tx.schoolTiming.upsert({
          where: { schoolId_academicYearId: { schoolId: tenant.schoolId, academicYearId } },
          create: { schoolId: tenant.schoolId, academicYearId, createdBy: tenant.userId, ...data },
          update: data,
        });
      }),
    );
    await this.record(tx, tenant, 'academics.timings_saved', 'school_timing', row.id, {
      periodCount: row.periodCount,
      periodMinutes: row.periodMinutes,
    });
    return timing(row);
  }

  // Classes -----------------------------------------------------------------------------------------

  async listClasses(tenant: TenantContext) {
    const rows = await this.run(tenant, (tx) =>
      tx.class.findMany({
        orderBy: [{ grade: 'asc' }, { displayOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          grade: true,
          displayOrder: true,
          status: true,
          _count: { select: { subjects: true } },
        },
      }),
    );
    return {
      items: rows.map(({ _count, ...c }) => ({ ...c, subjectCount: _count.subjects })),
    };
  }

  async createClass(tenant: TenantContext, dto: CreateClassDto, tx?: Tx) {
    const created = await dbCall(
      () =>
        this.runIn(tx, tenant, (tx) =>
          tx.class.create({
            data: {
              schoolId: tenant.schoolId,
              name: dto.name.trim(),
              grade: dto.grade,
              displayOrder: dto.displayOrder ?? dto.grade,
              createdBy: tenant.userId,
            },
            select: { id: true, name: true, grade: true, displayOrder: true, status: true },
          }),
        ),
      { conflict: 'A class with this name already exists' },
    );
    await this.record(tx, tenant, 'academics.class_created', 'class', created.id, {
      grade: created.grade,
    });
    return created;
  }

  async updateClass(tenant: TenantContext, classId: string, dto: UpdateClassDto, tx?: Tx) {
    const updated = await dbCall(
      () =>
        this.runIn(tx, tenant, (tx) =>
          tx.class.update({
            where: { id: classId },
            data: { name: dto.name?.trim(), displayOrder: dto.displayOrder, status: dto.status },
            select: { id: true, name: true, grade: true, displayOrder: true, status: true },
          }),
        ),
      { conflict: 'A class with this name already exists' },
    );
    await this.record(tx, tenant, 'academics.class_updated', 'class', classId, {
      status: updated.status,
    });
    return updated;
  }

  /** Setup wizard: creates the classes that do not exist yet, then their sections for the year. */
  async bulkSetup(tenant: TenantContext, dto: BulkSetupClassesDto, tx?: Tx) {
    const result = await dbCall(() =>
      this.runIn(tx, tenant, async (tx) => {
        const yearExists = await tx.academicYear.count({ where: { id: dto.academicYearId } });
        if (!yearExists) {
          throw notFound('Academic year');
        }
        const schoolMediumId = await soleMediumId(tx);
        let classesCreated = 0;
        let sectionsCreated = 0;
        for (const item of dto.classes) {
          const name = item.name.trim();
          let cls = await tx.class.findFirst({ where: { name }, select: { id: true } });
          if (!cls) {
            cls = await tx.class.create({
              data: {
                schoolId: tenant.schoolId,
                name,
                grade: item.grade,
                displayOrder: item.grade,
                createdBy: tenant.userId,
              },
              select: { id: true },
            });
            classesCreated++;
          }
          const created = await tx.section.createMany({
            data: dto.sectionNames.map((s) => ({
              schoolId: tenant.schoolId,
              academicYearId: dto.academicYearId,
              classId: cls.id,
              name: s.trim(),
              schoolMediumId,
              createdBy: tenant.userId,
            })),
            skipDuplicates: true,
          });
          sectionsCreated += created.count;
        }
        return { classesCreated, sectionsCreated };
      }),
    );
    await this.record(
      tx,
      tenant,
      'academics.class_created',
      'academic_year',
      dto.academicYearId,
      undefined,
      result,
    );
    return result;
  }

  // Sections ----------------------------------------------------------------------------------------

  /** Section display data for other modules: id -> { className, name, grade }. */
  async sectionLabels(
    schoolId: string,
    sectionIds: string[],
  ): Promise<Map<string, { className: string; name: string; grade: number }>> {
    return withSchoolContext(this.prisma, schoolId, (tx) => this.sectionLabelsIn(tx, sectionIds));
  }

  /** The same, inside the caller's open school-context transaction (saves a transaction). */
  async sectionLabelsIn(
    tx: Parameters<Parameters<typeof withSchoolContext>[2]>[0],
    sectionIds: string[],
  ): Promise<Map<string, { className: string; name: string; grade: number }>> {
    if (sectionIds.length === 0) {
      return new Map();
    }
    const rows = await tx.section.findMany({
      where: { id: { in: [...new Set(sectionIds)] } },
      select: { id: true, name: true, class: { select: { name: true, grade: true } } },
    });
    return new Map(
      rows.map((s) => [s.id, { className: s.class.name, name: s.name, grade: s.class.grade }]),
    );
  }

  /** The academic year a section belongs to (dates as YYYY-MM-DD), or null for an unknown section. */
  async sectionYear(
    schoolId: string,
    sectionId: string,
  ): Promise<{ startsOn: string; endsOn: string } | null> {
    const row = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.section.findUnique({
        where: { id: sectionId },
        select: { academicYear: { select: { startsOn: true, endsOn: true } } },
      }),
    );
    return row
      ? {
          startsOn: fromDbDate(row.academicYear.startsOn),
          endsOn: fromDbDate(row.academicYear.endsOn),
        }
      : null;
  }

  /** The active academic year and its section ids, or null before a year is active. */
  async activeYear(schoolId: string): Promise<{ id: string; sectionIds: Set<string> } | null> {
    const row = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.academicYear.findFirst({
        where: { status: 'active' },
        select: { id: true, sections: { select: { id: true } } },
      }),
    );
    return row ? { id: row.id, sectionIds: new Set(row.sections.map((s) => s.id)) } : null;
  }

  /** Subject names by id, for other modules' responses. */
  async subjectLabels(schoolId: string, subjectIds: string[]): Promise<Map<string, string>> {
    if (subjectIds.length === 0) {
      return new Map();
    }
    const rows = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.subject.findMany({
        where: { id: { in: [...new Set(subjectIds)] } },
        select: { id: true, name: true },
      }),
    );
    return new Map(rows.map((s) => [s.id, s.name]));
  }

  /**
   * For the students module, inside its school-context transaction: the academic year of an
   * active section of this school (null if there is none).
   */
  async sectionForEnrollment(
    tx: Parameters<Parameters<typeof withSchoolContext>[2]>[0],
    sectionId: string,
  ): Promise<{ academicYearId: string; className: string; name: string } | null> {
    const section = await tx.section.findFirst({
      where: { id: sectionId, status: 'active' },
      select: { academicYearId: true, name: true, class: { select: { name: true } } },
    });
    return section
      ? {
          academicYearId: section.academicYearId,
          className: section.class.name,
          name: section.name,
        }
      : null;
  }

  async listSections(tenant: TenantContext, query: ListSectionsQuery) {
    const rows = await this.run(tenant, (tx) =>
      tx.section.findMany({
        where: { academicYearId: query.academicYearId, classId: query.classId },
        orderBy: [{ class: { grade: 'asc' } }, { class: { name: 'asc' } }, { name: 'asc' }],
        select: {
          id: true,
          academicYearId: true,
          classId: true,
          name: true,
          capacity: true,
          status: true,
          schoolMediumId: true,
          class: { select: { name: true, grade: true } },
          _count: { select: { enrollments: { where: { status: 'active' } } } },
        },
      }),
    );
    return {
      items: rows.map(({ class: cls, _count, ...s }) => ({
        ...s,
        className: cls.name,
        grade: cls.grade,
        studentCount: _count.enrollments,
      })),
    };
  }

  async createSection(tenant: TenantContext, dto: CreateSectionDto, tx?: Tx) {
    const created = await dbCall(
      () =>
        this.runIn(tx, tenant, async (tx) =>
          tx.section.create({
            data: {
              schoolId: tenant.schoolId,
              academicYearId: dto.academicYearId,
              classId: dto.classId,
              name: dto.name.trim(),
              capacity: dto.capacity ?? null,
              schoolMediumId: dto.schoolMediumId ?? (await soleMediumId(tx)),
              createdBy: tenant.userId,
            },
            select: SECTION_SELECT,
          }),
        ),
      { conflict: 'This class already has a section with that name this year' },
    );
    await this.record(tx, tenant, 'academics.section_created', 'section', created.id, {
      schoolMediumId: created.schoolMediumId,
    });
    return created;
  }

  async updateSection(tenant: TenantContext, sectionId: string, dto: UpdateSectionDto, tx?: Tx) {
    const updated = await dbCall(
      () =>
        this.runIn(tx, tenant, (tx) =>
          tx.section.update({
            where: { id: sectionId },
            data: {
              name: dto.name?.trim(),
              capacity: dto.capacity,
              status: dto.status,
              schoolMediumId: dto.schoolMediumId,
            },
            select: SECTION_SELECT,
          }),
        ),
      { conflict: 'This class already has a section with that name this year' },
    );
    await this.record(tx, tenant, 'academics.section_updated', 'section', sectionId, {
      status: updated.status,
      schoolMediumId: updated.schoolMediumId,
    });
    return updated;
  }

  // Subjects ----------------------------------------------------------------------------------------

  async listSubjects(tenant: TenantContext) {
    const items = await this.run(tenant, (tx) =>
      tx.subject.findMany({ orderBy: { name: 'asc' }, select: SUBJECT_SELECT }),
    );
    return { items };
  }

  async createSubject(tenant: TenantContext, dto: CreateSubjectDto, tx?: Tx) {
    const created = await dbCall(
      () =>
        this.runIn(tx, tenant, (tx) =>
          tx.subject.create({
            data: {
              schoolId: tenant.schoolId,
              name: dto.name.trim(),
              code: dto.code,
              createdBy: tenant.userId,
            },
            select: SUBJECT_SELECT,
          }),
        ),
      { conflict: 'A subject with this code already exists' },
    );
    await this.record(tx, tenant, 'academics.subject_created', 'subject', created.id);
    return created;
  }

  async updateSubject(tenant: TenantContext, subjectId: string, dto: UpdateSubjectDto, tx?: Tx) {
    const updated = await dbCall(() =>
      this.runIn(tx, tenant, (tx) =>
        tx.subject.update({
          where: { id: subjectId },
          data: { name: dto.name?.trim(), status: dto.status },
          select: SUBJECT_SELECT,
        }),
      ),
    );
    await this.record(tx, tenant, 'academics.subject_updated', 'subject', subjectId, {
      status: updated.status,
    });
    return updated;
  }

  // Class subjects ----------------------------------------------------------------------------------

  async listClassSubjects(tenant: TenantContext, classId: string, tx?: Tx) {
    const rows = await this.runIn(tx, tenant, async (tx) => {
      if (!(await tx.class.count({ where: { id: classId } }))) {
        throw notFound('Class');
      }
      return tx.classSubject.findMany({
        where: { classId },
        orderBy: { subject: { name: 'asc' } },
        select: { subject: { select: SUBJECT_SELECT } },
      });
    });
    return { items: rows.map((r) => r.subject) };
  }

  /** Replaces the class's subject list with exactly these subjects. */
  async setClassSubjects(tenant: TenantContext, classId: string, subjectIds: string[], tx?: Tx) {
    await dbCall(() =>
      this.runIn(tx, tenant, async (tx) => {
        if (!(await tx.class.count({ where: { id: classId } }))) {
          throw notFound('Class');
        }
        await tx.classSubject.deleteMany({ where: { classId, subjectId: { notIn: subjectIds } } });
        await tx.classSubject.createMany({
          data: subjectIds.map((subjectId) => ({
            schoolId: tenant.schoolId,
            classId,
            subjectId,
            createdBy: tenant.userId,
          })),
          skipDuplicates: true,
        });
      }),
    );
    await this.record(tx, tenant, 'academics.class_subjects_set', 'class', classId, {
      subjects: subjectIds.length,
    });
    return this.listClassSubjects(tenant, classId, tx);
  }

  /**
   * Class subjects by name, as the setup screens pick them: a name the school has (any case) is
   * reused, a new one is created with a code made from the name. Then the class gets exactly these.
   */
  async setClassSubjectsByName(tenant: TenantContext, classId: string, names: string[], tx: Tx) {
    const wanted = [...new Map(names.map((n) => [n.trim().toLowerCase(), n.trim()])).values()];
    const existing = await tx.subject.findMany({ select: { id: true, name: true, code: true } });
    const byName = new Map(existing.map((x) => [x.name.toLowerCase(), x.id]));
    const codes = new Set(existing.map((x) => x.code));
    const ids: string[] = [];
    for (const name of wanted) {
      let id = byName.get(name.toLowerCase());
      if (!id) {
        const code = subjectCode(name, codes);
        codes.add(code);
        id = (await this.createSubject(tenant, { name, code }, tx)).id;
      }
      ids.push(id);
    }
    return this.setClassSubjects(tenant, classId, ids, tx);
  }

  /**
   * A class's full section list for one year: names it lacks are added (a closed section with that
   * name is reopened), sections not named are closed. Their history stays.
   */
  async setClassSections(
    tenant: TenantContext,
    classId: string,
    academicYearId: string,
    names: string[],
    tx: Tx,
  ) {
    const current = await tx.section.findMany({
      where: { classId, academicYearId },
      select: { id: true, name: true, status: true },
    });
    const wanted = names.map((n) => n.trim());
    for (const sec of current) {
      const keep = wanted.includes(sec.name);
      if (keep !== (sec.status === 'active')) {
        await this.updateSection(tenant, sec.id, { status: keep ? 'active' : 'inactive' }, tx);
      }
    }
    for (const name of wanted.filter((n) => !current.some((c) => c.name === n))) {
      await this.createSection(tenant, { academicYearId, classId, name }, tx);
    }
  }

  // Mediums ----------------------------------------------------------------------------------------

  async listMediums(tenant: TenantContext) {
    const rows = await this.run(tenant, (tx) =>
      tx.schoolMedium.findMany({
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { ...MEDIUM_SELECT, _count: { select: { sections: true } } },
      }),
    );
    return { items: rows.map(({ _count, ...m }) => ({ ...m, sectionCount: _count.sections })) };
  }

  /** Adds a medium. When it is the school's only one, every section without a medium gets it. */
  async addMedium(tenant: TenantContext, dto: AddMediumDto, tx?: Tx) {
    const semiEnglish = dto.semiEnglish ?? false;
    if (semiEnglish && !canBeSemiEnglish(dto.languageCode)) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'invalid_medium',
        'English medium cannot be semi-English',
      );
    }
    const { medium, sectionsAssigned } = await dbCall(
      () =>
        this.runIn(tx, tenant, async (tx) => {
          const medium = await tx.schoolMedium.create({
            data: {
              schoolId: tenant.schoolId,
              languageCode: dto.languageCode,
              semiEnglish,
              createdBy: tenant.userId,
            },
            select: MEDIUM_SELECT,
          });
          const only = (await soleMediumId(tx)) === medium.id;
          const assigned = only
            ? await tx.section.updateMany({
                where: { schoolMediumId: null },
                data: { schoolMediumId: medium.id },
              })
            : { count: 0 };
          return { medium, sectionsAssigned: assigned.count };
        }),
      { conflict: 'The school already has this medium' },
    );
    await this.record(tx, tenant, 'academics.medium_added', 'school_medium', medium.id, {
      languageCode: medium.languageCode,
      semiEnglish: medium.semiEnglish,
      sectionsAssigned,
    });
    return { ...medium, sectionCount: sectionsAssigned };
  }

  /** 409 medium_in_use while a section or syllabus uses it (the foreign keys say so). */
  async removeMedium(tenant: TenantContext, mediumId: string, tx?: Tx) {
    const removed = await this.runIn(tx, tenant, async (tx) => {
      const medium = await tx.schoolMedium.findUnique({
        where: { id: mediumId },
        select: MEDIUM_SELECT,
      });
      if (!medium) {
        throw notFound('Medium');
      }
      await tx.schoolMedium.delete({ where: { id: mediumId } });
      return medium;
    }).catch((error: unknown) => {
      if (error instanceof ApiException) {
        throw error;
      }
      // mapDbError turns a foreign-key violation (sections, syllabi) into 400 invalid_reference.
      const mapped = catchSync(() => mapDbError(error));
      if (mapped instanceof ApiException && mapped.getStatus() === 400) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'medium_in_use',
          'A section or syllabus uses this medium. Move them to another medium first',
        );
      }
      throw mapped;
    });
    await this.record(tx, tenant, 'academics.medium_removed', 'school_medium', mediumId, {
      languageCode: removed.languageCode,
      semiEnglish: removed.semiEnglish,
    });
  }

  // For the syllabus module, inside its school-context transaction ---------------------------------

  /**
   * What a syllabus for (class, subject, medium) is about: the class grade, the subject name and
   * the medium. 404 for an unknown class or medium, 400 subject_not_in_class otherwise.
   */
  async syllabusScope(
    tx: Tx,
    ids: { classId: string; subjectId: string; schoolMediumId: string },
  ): Promise<{ grade: number; subjectName: string; languageCode: string; semiEnglish: boolean }> {
    const cls = await tx.class.findUnique({ where: { id: ids.classId }, select: { grade: true } });
    const medium = await tx.schoolMedium.findUnique({
      where: { id: ids.schoolMediumId },
      select: MEDIUM_SELECT,
    });
    const link = await tx.classSubject.findFirst({
      where: { classId: ids.classId, subjectId: ids.subjectId },
      select: { subject: { select: { name: true } } },
    });
    if (!cls) {
      throw notFound('Class');
    }
    if (!medium) {
      throw notFound('Medium');
    }
    if (!link) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'subject_not_in_class',
        'Add this subject to the class first',
      );
    }
    return {
      grade: cls.grade,
      subjectName: link.subject.name,
      languageCode: medium.languageCode,
      semiEnglish: medium.semiEnglish,
    };
  }

  /** A section's class and medium (null if there is no such section). */
  sectionScope(tx: Tx, sectionId: string) {
    return tx.section.findUnique({
      where: { id: sectionId },
      select: { classId: true, schoolMediumId: true },
    });
  }
}

const SECTION_SELECT = {
  id: true,
  academicYearId: true,
  classId: true,
  name: true,
  capacity: true,
  status: true,
  schoolMediumId: true,
} as const;

const MEDIUM_SELECT = { id: true, languageCode: true, semiEnglish: true } as const;

function catchSync(fn: () => unknown): unknown {
  try {
    return fn();
  } catch (error) {
    return error;
  }
}

/** The school's medium when it has exactly one (new sections get it), else null. */
async function soleMediumId(tx: Tx): Promise<string | null> {
  const mediums = await tx.schoolMedium.findMany({ select: { id: true }, take: 2 });
  return mediums.length === 1 ? mediums[0]!.id : null;
}

const SUBJECT_SELECT = { id: true, name: true, code: true, status: true } as const;

function assertRange(startsOn: string, endsOn: string) {
  if (endsOn <= startsOn) {
    throw new ApiException(
      HttpStatus.BAD_REQUEST,
      'invalid_dates',
      'The end date must be after the start date',
    );
  }
}

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h! * 60 + m!;
}

function timing(row: {
  id: string;
  academicYearId: string;
  workingDays: number[];
  dayStart: Date;
  dayEnd: Date;
  periodMinutes: number;
  periodCount: number;
  updatedAt: Date;
}) {
  return {
    id: row.id,
    academicYearId: row.academicYearId,
    workingDays: row.workingDays,
    dayStart: fromDbTime(row.dayStart),
    dayEnd: fromDbTime(row.dayEnd),
    periodMinutes: row.periodMinutes,
    periodCount: row.periodCount,
    updatedAt: row.updatedAt,
  };
}

/** A subject code (1-12 of A-Z, 0-9, -) from its name, unique among `taken`: "Physical education"
 * -> "PHYSICALEDUC", then "PHYSICALED-2" and so on. */
export function subjectCode(name: string, taken: Set<string>): string {
  const base =
    name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12) || 'SUBJECT';
  for (let n = 1; ; n++) {
    const code = n === 1 ? base : `${base.slice(0, 12 - String(n).length - 1)}-${n}`;
    if (!taken.has(code)) {
      return code;
    }
  }
}
