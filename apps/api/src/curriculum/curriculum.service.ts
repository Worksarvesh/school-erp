import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  type CurriculumSubjectsQuery,
  type CurriculumTextbooksQuery,
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_BOARD_CODE,
} from './curriculum.dto.js';

// Chapters with needs_review = true have unreadable or doubtful titles and never leave the API.
const CLEAN = { needsReview: false } satisfies Prisma.CurriculumChapterWhereInput;

const TEXTBOOK = {
  bookId: true,
  boardCode: true,
  academicYear: true,
  grade: true,
  stage: true,
  streams: true,
  medium: true,
  subjectCode: true,
  subjectName: true,
  subjectCategory: true,
  title: true,
  theoryMarks: true,
  marksWithOptions: true,
  hasPractical: true,
  sourceUrl: true,
} satisfies Prisma.CurriculumTextbookSelect;

/** The textbook filters; a stream also matches books for every stream ('Common'). */
export function textbookWhere(
  q: CurriculumSubjectsQuery & { subjectName?: string },
): Prisma.CurriculumTextbookWhereInput {
  return {
    boardCode: q.boardCode,
    academicYear: q.academicYear,
    grade: q.grade,
    ...(q.medium !== undefined && { medium: q.medium }),
    ...(q.subjectName !== undefined && { subjectName: q.subjectName }),
    ...(q.stream !== undefined && {
      OR: [{ streams: { has: q.stream } }, { streams: { has: 'Common' } }],
    }),
  };
}

/**
 * Read-only Maharashtra Board textbook catalogue (`curriculum_textbooks`, `curriculum_chapters`):
 * global reference data, no school_id; the app role may only SELECT it. Never writes.
 */
@Injectable()
export class CurriculumService {
  constructor(private readonly prisma: PrismaService) {}

  /** Ordered by subject, title, bookId; the cursor is the last bookId of the previous page. */
  async listTextbooks(q: CurriculumTextbooksQuery) {
    if (
      q.cursor !== undefined &&
      !(await this.prisma.curriculumTextbook.findUnique({
        where: { bookId: q.cursor },
        select: { bookId: true },
      }))
    ) {
      throw new ApiException(HttpStatus.BAD_REQUEST, 'validation_failed', 'Invalid cursor');
    }
    const rows = await this.prisma.curriculumTextbook.findMany({
      where: textbookWhere(q),
      select: { ...TEXTBOOK, _count: { select: { chapters: { where: CLEAN } } } },
      orderBy: [{ subjectName: 'asc' }, { title: 'asc' }, { bookId: 'asc' }],
      ...(q.cursor !== undefined && { cursor: { bookId: q.cursor }, skip: 1 }),
      take: q.limit + 1,
    });
    const items = rows
      .slice(0, q.limit)
      .map(({ _count, ...book }) => ({ ...book, chapterCount: _count.chapters }));
    return {
      items,
      nextCursor: rows.length > q.limit ? (items.at(-1)?.bookId ?? null) : null,
    };
  }

  async findTextbook(bookId: string) {
    const book = await this.prisma.curriculumTextbook.findUnique({
      where: { bookId },
      select: {
        ...TEXTBOOK,
        curriculumFramework: true,
        learningOutcomes: true,
        chapters: {
          where: CLEAN,
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            sortOrder: true,
            section: true,
            chapterNo: true,
            title: true,
            subtopics: true,
          },
        },
      },
    });
    if (!book) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Textbook not found');
    }
    return book;
  }

  /**
   * For the syllabus module: every default-board, default-year textbook of a grade matching any
   * filter, with its clean chapter count, in subject, title, bookId order. Bounded by the
   * catalogue (a few dozen books per grade and medium), so not paginated.
   */
  async booksForGrade(
    grade: number,
    filters: {
      medium: string;
      categories?: { in: readonly string[] } | { notIn: readonly string[] };
    }[],
  ) {
    const rows = await this.prisma.curriculumTextbook.findMany({
      where: {
        boardCode: DEFAULT_BOARD_CODE,
        academicYear: DEFAULT_ACADEMIC_YEAR,
        grade,
        OR: filters.map((f) => ({
          medium: f.medium,
          ...(f.categories &&
            ('in' in f.categories
              ? { subjectCategory: { in: [...f.categories.in] } }
              : { subjectCategory: { notIn: [...f.categories.notIn] } })),
        })),
      },
      select: { ...TEXTBOOK, _count: { select: { chapters: { where: CLEAN } } } },
      orderBy: [{ subjectName: 'asc' }, { title: 'asc' }, { bookId: 'asc' }],
    });
    return rows.map(({ _count, ...book }) => ({ ...book, chapterCount: _count.chapters }));
  }

  /** Distinct subjects of a grade, by category then name, with how many textbooks each has. */
  async listSubjects(q: CurriculumSubjectsQuery) {
    const groups = await this.prisma.curriculumTextbook.groupBy({
      by: ['subjectCategory', 'subjectName'],
      where: textbookWhere(q),
      _count: { _all: true },
      orderBy: [{ subjectCategory: 'asc' }, { subjectName: 'asc' }],
    });
    return {
      items: groups.map((g) => ({
        subjectName: g.subjectName,
        subjectCategory: g.subjectCategory,
        textbookCount: g._count._all,
      })),
    };
  }
}
