import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { dbCall } from '../common/db-errors.js';
import { ApiException } from '../common/errors.js';
import { CurriculumService } from '../curriculum/curriculum.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import { StudentsService } from '../students/students.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type {
  CreateChapterDto,
  CreateSyllabusDto,
  ListSyllabiQuery,
  SuggestionsQuery,
  UpdateChapterDto,
} from './syllabus.dto.js';
import {
  boardSupported,
  catalogueMedium,
  cleanTopics,
  rankBooks,
  splitTopics,
} from './syllabus.rules.js';

type Tx = Prisma.TransactionClient;

const notFound = (what: string) =>
  new ApiException(HttpStatus.NOT_FOUND, 'not_found', `${what} not found`);

const CHAPTER_SELECT = {
  id: true,
  sortOrder: true,
  section: true,
  chapterNo: true,
  title: true,
  topics: true,
  sourceChapterId: true,
} as const;

const SYLLABUS_SELECT = {
  id: true,
  academicYearId: true,
  classId: true,
  subjectId: true,
  schoolMediumId: true,
  sourceBookId: true,
  status: true,
  publishedAt: true,
  updatedAt: true,
  subject: { select: { name: true, code: true } },
} as const;

type SyllabusRow = Prisma.SyllabusGetPayload<{ select: typeof SYLLABUS_SELECT }>;
const syllabus = ({ subject, ...s }: SyllabusRow) => ({
  ...s,
  subjectName: subject.name,
  subjectCode: subject.code,
});

/**
 * The school's own syllabus per (academic year, class, subject, medium): ordered chapters, copied
 * from the curriculum catalogue or typed by hand, then edited freely. Owns `syllabi` and
 * `syllabus_chapters`. Students see published syllabi only.
 */
@Injectable()
export class SyllabusService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly academics: AcademicsService,
    private readonly students: StudentsService,
    private readonly curriculum: CurriculumService,
  ) {}

  private run<T>(tenant: TenantContext, fn: (tx: Tx) => Promise<T>) {
    return withSchoolContext(this.prisma, tenant.schoolId, fn);
  }

  private record(
    tenant: TenantContext,
    action: Parameters<AuditService['record']>[0]['action'],
    syllabusId: string,
    newValue?: Record<string, string | number | boolean | null>,
  ) {
    return this.audit.record({
      action,
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType: 'syllabus',
      targetId: syllabusId,
      newValue,
    });
  }

  /**
   * Locks the syllabus row for a chapter change (so two edits never pick the same position) and
   * marks it changed by this user. 404 if it does not exist in this school.
   */
  private async touch(tx: Tx, tenant: TenantContext, syllabusId: string) {
    const { count } = await tx.syllabus.updateMany({
      where: { id: syllabusId },
      data: { updatedBy: tenant.userId, updatedAt: new Date() },
    });
    if (count === 0) {
      throw notFound('Syllabus');
    }
  }

  // Suggestions -------------------------------------------------------------------------------------

  /**
   * Catalogue textbooks for a class subject in one school medium, best subject-name match first.
   * Empty with a reason when the board has no catalogue (board_not_supported) or the medium has no
   * books for the class grade (no_books_for_medium).
   */
  async suggestions(tenant: TenantContext, q: SuggestionsQuery) {
    const { school, scope } = await this.run(tenant, async (tx) => ({
      school: await tx.school.findUniqueOrThrow({
        where: { id: tenant.schoolId },
        select: { board: true, boardState: true },
      }),
      scope: await this.academics.syllabusScope(tx, q),
    }));
    if (!boardSupported(school)) {
      return { reason: 'board_not_supported' as const, items: [] };
    }
    const books = await this.curriculum.booksForGrade(
      scope.grade,
      catalogueMedium(scope, scope.subjectName),
    );
    if (books.length === 0) {
      return { reason: 'no_books_for_medium' as const, items: [] };
    }
    return { reason: null, items: rankBooks(books, scope.subjectName) };
  }

  // Syllabi -----------------------------------------------------------------------------------------

  async list(tenant: TenantContext, q: ListSyllabiQuery) {
    const rows = await this.run(tenant, (tx) =>
      tx.syllabus.findMany({
        where: {
          academicYearId: q.academicYearId,
          classId: q.classId,
          schoolMediumId: q.schoolMediumId,
        },
        orderBy: [{ subject: { name: 'asc' } }, { id: 'asc' }],
        select: { ...SYLLABUS_SELECT, _count: { select: { chapters: true } } },
      }),
    );
    return {
      items: rows.map(({ _count, ...s }) => ({ ...syllabus(s), chapterCount: _count.chapters })),
    };
  }

  /** One syllabus with its chapters, and the catalogue book it came from (null if gone). */
  async get(tenant: TenantContext, syllabusId: string) {
    const row = await this.run(tenant, (tx) =>
      tx.syllabus.findUnique({
        where: { id: syllabusId },
        select: {
          ...SYLLABUS_SELECT,
          chapters: { orderBy: { sortOrder: 'asc' }, select: CHAPTER_SELECT },
        },
      }),
    );
    if (!row) {
      throw notFound('Syllabus');
    }
    const { chapters, ...s } = row;
    return { ...syllabus(s), sourceBook: await this.bookSummary(s.sourceBookId), chapters };
  }

  private async bookSummary(bookId: string | null) {
    if (bookId === null) {
      return null;
    }
    const book = await this.curriculum.findTextbook(bookId).catch(() => null);
    return book
      ? {
          bookId: book.bookId,
          title: book.title,
          medium: book.medium,
          subjectName: book.subjectName,
          sourceUrl: book.sourceUrl,
          chapterCount: book.chapters.length,
        }
      : null;
  }

  async create(tenant: TenantContext, dto: CreateSyllabusDto) {
    const created = await dbCall(
      () =>
        this.run(tenant, async (tx) => {
          await this.academics.syllabusScope(tx, dto);
          return tx.syllabus.create({
            data: {
              schoolId: tenant.schoolId,
              academicYearId: dto.academicYearId,
              classId: dto.classId,
              subjectId: dto.subjectId,
              schoolMediumId: dto.schoolMediumId,
              createdBy: tenant.userId,
              updatedBy: tenant.userId,
            },
            select: SYLLABUS_SELECT,
          });
        }),
      { conflict: 'This class subject already has a syllabus in this medium and year' },
    );
    await this.record(tenant, 'syllabus.created', created.id);
    return { ...syllabus(created), sourceBook: null, chapters: [] };
  }

  /**
   * Copies a catalogue textbook's clean chapters (needs_review = false) into the syllabus, text
   * unchanged. 409 syllabus_has_chapters when it already has chapters, unless replace is true.
   * A book with no clean chapters is still recorded as the source (its title and PDF link).
   */
  async importBook(tenant: TenantContext, syllabusId: string, bookId: string, replace: boolean) {
    const book = await this.curriculum.findTextbook(bookId);
    const imported = await this.run(tenant, async (tx) => {
      await this.touch(tx, tenant, syllabusId);
      const existing = await tx.syllabusChapter.count({ where: { syllabusId } });
      if (existing > 0 && !replace) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'syllabus_has_chapters',
          'This syllabus already has chapters. Replace them to use this book',
        );
      }
      await tx.syllabusChapter.deleteMany({ where: { syllabusId } });
      await tx.syllabusChapter.createMany({
        data: book.chapters.map((c, i) => ({
          schoolId: tenant.schoolId,
          syllabusId,
          sortOrder: i + 1,
          section: c.section,
          chapterNo: c.chapterNo,
          title: c.title,
          topics: splitTopics(c.subtopics),
          sourceChapterId: c.id,
          createdBy: tenant.userId,
        })),
      });
      await tx.syllabus.update({ where: { id: syllabusId }, data: { sourceBookId: book.bookId } });
      return { replaced: existing };
    });
    await this.record(tenant, 'syllabus.imported', syllabusId, {
      bookId: book.bookId,
      chapters: book.chapters.length,
      replaced: imported.replaced,
    });
    return this.get(tenant, syllabusId);
  }

  /**
   * Students see published syllabi only. An empty syllabus cannot be published. With `outer`, runs
   * inside that transaction (an approved setup change) and returns nothing.
   */
  async setPublished(tenant: TenantContext, syllabusId: string, published: boolean, outer?: Tx) {
    const write = async (tx: Tx) => {
      await this.touch(tx, tenant, syllabusId);
      if (published && (await tx.syllabusChapter.count({ where: { syllabusId } })) === 0) {
        throw new ApiException(
          HttpStatus.BAD_REQUEST,
          'syllabus_empty',
          'Add at least one chapter before publishing',
        );
      }
      await tx.syllabus.update({
        where: { id: syllabusId },
        data: published
          ? { status: 'published', publishedAt: new Date() }
          : { status: 'draft', publishedAt: null },
      });
    };
    const action = published ? 'syllabus.published' : 'syllabus.unpublished';
    if (outer) {
      await write(outer);
      await this.audit.recordIn(outer, {
        action,
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'syllabus',
        targetId: syllabusId,
      });
      return null;
    }
    await this.run(tenant, write);
    await this.record(tenant, action, syllabusId);
    return this.get(tenant, syllabusId);
  }

  /** Drafts only: a published syllabus is unpublished first (for an Admin, through approval). */
  async remove(tenant: TenantContext, syllabusId: string) {
    await this.run(tenant, async (tx) => {
      const found = await tx.syllabus.findUnique({
        where: { id: syllabusId },
        select: { status: true },
      });
      if (!found) {
        throw notFound('Syllabus');
      }
      if (found.status === 'published') {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'syllabus_published',
          'Unpublish this syllabus before deleting it',
        );
      }
      await tx.syllabus.delete({ where: { id: syllabusId } });
    });
    await this.record(tenant, 'syllabus.deleted', syllabusId);
  }

  // Chapters ----------------------------------------------------------------------------------------

  /** Adds a chapter at the end. */
  async addChapter(tenant: TenantContext, syllabusId: string, dto: CreateChapterDto) {
    const chapter = await dbCall(() =>
      this.run(tenant, async (tx) => {
        await this.touch(tx, tenant, syllabusId);
        const last = await tx.syllabusChapter.aggregate({
          where: { syllabusId },
          _max: { sortOrder: true },
        });
        return tx.syllabusChapter.create({
          data: {
            schoolId: tenant.schoolId,
            syllabusId,
            sortOrder: (last._max.sortOrder ?? 0) + 1,
            title: dto.title.trim(),
            section: dto.section?.trim() || null,
            chapterNo: dto.chapterNo?.trim() || null,
            topics: cleanTopics(dto.topics) ?? [],
            createdBy: tenant.userId,
          },
          select: CHAPTER_SELECT,
        });
      }),
    );
    await this.record(tenant, 'syllabus.chapter_added', syllabusId, { chapterId: chapter.id });
    return chapter;
  }

  async updateChapter(
    tenant: TenantContext,
    syllabusId: string,
    chapterId: string,
    dto: UpdateChapterDto,
  ) {
    const blankToNull = (v: string | null | undefined) =>
      v === undefined ? undefined : v?.trim() || null;
    const chapter = await dbCall(() =>
      this.run(tenant, async (tx) => {
        await this.touch(tx, tenant, syllabusId);
        const { count } = await tx.syllabusChapter.updateMany({
          where: { id: chapterId, syllabusId },
          data: {
            title: dto.title?.trim(),
            section: blankToNull(dto.section),
            chapterNo: blankToNull(dto.chapterNo),
            topics: cleanTopics(dto.topics),
          },
        });
        if (count === 0) {
          throw notFound('Chapter');
        }
        return tx.syllabusChapter.findUniqueOrThrow({
          where: { id: chapterId },
          select: CHAPTER_SELECT,
        });
      }),
    );
    await this.record(tenant, 'syllabus.chapter_updated', syllabusId, { chapterId });
    return chapter;
  }

  async deleteChapter(tenant: TenantContext, syllabusId: string, chapterId: string) {
    await this.run(tenant, async (tx) => {
      await this.touch(tx, tenant, syllabusId);
      const { count } = await tx.syllabusChapter.deleteMany({
        where: { id: chapterId, syllabusId },
      });
      if (count === 0) {
        throw notFound('Chapter');
      }
      // A published syllabus never stays empty: with its last chapter gone it is a draft again.
      if ((await tx.syllabusChapter.count({ where: { syllabusId } })) === 0) {
        await tx.syllabus.updateMany({
          where: { id: syllabusId, status: 'published' },
          data: { status: 'draft', publishedAt: null },
        });
      }
    });
    await this.record(tenant, 'syllabus.chapter_deleted', syllabusId, { chapterId });
  }

  /** Puts every chapter in the given order (1..n). The list must hold each chapter exactly once. */
  async reorder(tenant: TenantContext, syllabusId: string, chapterIds: string[]) {
    await this.run(tenant, async (tx) => {
      await this.touch(tx, tenant, syllabusId);
      const current = await tx.syllabusChapter.findMany({
        where: { syllabusId },
        select: { id: true },
      });
      const wanted = new Set(chapterIds);
      if (current.length !== chapterIds.length || current.some((c) => !wanted.has(c.id))) {
        throw new ApiException(
          HttpStatus.BAD_REQUEST,
          'invalid_order',
          'Send every chapter of the syllabus exactly once',
        );
      }
      // Negative positions first, then flip: the unique (syllabus, sort_order) index never sees a
      // clash halfway through.
      await tx.$executeRaw`
        UPDATE syllabus_chapters c SET sort_order = -v.ord, updated_at = now()
        FROM unnest(${chapterIds}::uuid[]) WITH ORDINALITY AS v(id, ord)
        WHERE c.id = v.id AND c.syllabus_id = ${syllabusId}::uuid`;
      await tx.$executeRaw`
        UPDATE syllabus_chapters SET sort_order = -sort_order
        WHERE syllabus_id = ${syllabusId}::uuid AND sort_order < 0`;
    });
    await this.record(tenant, 'syllabus.chapters_reordered', syllabusId, {
      chapters: chapterIds.length,
    });
    return this.get(tenant, syllabusId);
  }

  // Students ----------------------------------------------------------------------------------------

  /**
   * The caller's published syllabi: their active enrollment's year, class and section medium.
   * Empty with a reason when there is nothing to show yet.
   */
  async mine(tenant: TenantContext) {
    return this.run(tenant, async (tx) => {
      const empty = (
        reason: 'not_a_student' | 'not_enrolled' | 'section_medium_not_set' | 'none_published',
      ) => ({ reason, items: [] });
      const own = await this.students.ownEnrollment(tx, tenant.userId);
      if (!own) {
        return empty('not_a_student');
      }
      if (!own.enrollment) {
        return empty('not_enrolled');
      }
      const section = await this.academics.sectionScope(tx, own.enrollment.sectionId);
      if (!section?.schoolMediumId) {
        return empty('section_medium_not_set');
      }
      const rows = await tx.syllabus.findMany({
        where: {
          status: 'published',
          academicYearId: own.enrollment.academicYearId,
          classId: section.classId,
          schoolMediumId: section.schoolMediumId,
        },
        orderBy: [{ subject: { name: 'asc' } }, { id: 'asc' }],
        select: {
          id: true,
          subjectId: true,
          publishedAt: true,
          subject: { select: { name: true, code: true } },
          chapters: {
            orderBy: { sortOrder: 'asc' },
            select: {
              id: true,
              sortOrder: true,
              section: true,
              chapterNo: true,
              title: true,
              topics: true,
            },
          },
        },
      });
      if (rows.length === 0) {
        return empty('none_published');
      }
      return {
        reason: null,
        items: rows.map(({ subject, ...s }) => ({
          ...s,
          subjectName: subject.name,
          subjectCode: subject.code,
        })),
      };
    });
  }
}
