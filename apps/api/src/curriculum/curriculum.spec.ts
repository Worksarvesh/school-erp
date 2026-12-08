import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { PrismaService } from '../database/prisma.service.js';
import { CurriculumSubjectsQuery, CurriculumTextbooksQuery } from './curriculum.dto.js';
import { CurriculumService, textbookWhere } from './curriculum.service.js';

const parse = <T extends object>(cls: new () => T, plain: Record<string, string>) => {
  const dto = plainToInstance(cls, plain);
  return { dto, errors: validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }) };
};
const fields = (errors: { property: string }[]) => errors.map((e) => e.property).sort();

describe('curriculum DTOs', () => {
  it('needs grade 1-12 and fills the defaults', () => {
    const { dto, errors } = parse(CurriculumTextbooksQuery, { grade: '7' });
    expect(errors).toEqual([]);
    expect(dto).toMatchObject({
      grade: 7,
      boardCode: 'MSBSHSE',
      academicYear: '2026-27',
      limit: 50,
    });
    for (const grade of ['0', '13', '7.5', 'x']) {
      expect(fields(parse(CurriculumTextbooksQuery, { grade }).errors)).toEqual(['grade']);
    }
    expect(fields(parse(CurriculumSubjectsQuery, {}).errors)).toEqual(['grade']);
  });

  it('takes only the known mediums and streams, exact case', () => {
    const ok = parse(CurriculumTextbooksQuery, { grade: '11', medium: 'Tamil', stream: 'Arts' });
    expect(ok.errors).toEqual([]);
    const bad = parse(CurriculumSubjectsQuery, { grade: '11', medium: 'tamil', stream: 'Maths' });
    expect(fields(bad.errors)).toEqual(['medium', 'stream']);
  });

  it('limits limit to 1-100 and checks the cursor and academic year shape', () => {
    for (const limit of ['0', '101']) {
      expect(fields(parse(CurriculumTextbooksQuery, { grade: '1', limit }).errors)).toEqual([
        'limit',
      ]);
    }
    const bad = parse(CurriculumTextbooksQuery, {
      grade: '1',
      cursor: "1' OR '1'='1",
      academicYear: '2026',
    });
    expect(fields(bad.errors)).toEqual(['academicYear', 'cursor']);
    expect(fields(parse(CurriculumTextbooksQuery, { grade: '1', other: 'x' }).errors)).toEqual([
      'other',
    ]);
  });
});

describe('CurriculumService', () => {
  const base = { grade: 11, boardCode: 'MSBSHSE', academicYear: '2026-27' };

  it("a stream also matches books for every stream ('Common')", () => {
    expect(textbookWhere({ ...base, stream: 'Science' })).toEqual({
      ...base,
      OR: [{ streams: { has: 'Science' } }, { streams: { has: 'Common' } }],
    });
    expect(textbookWhere(base)).toEqual(base);
  });

  function serviceWith(rows: object[], cursorExists = true) {
    const findMany = vi.fn().mockResolvedValue(rows);
    const findUnique = vi.fn().mockResolvedValue(cursorExists ? { bookId: 'x' } : null);
    const prisma = { curriculumTextbook: { findMany, findUnique } } as unknown as PrismaService;
    return { service: new CurriculumService(prisma), findMany };
  }
  const row = (bookId: string) => ({ bookId, _count: { chapters: 2 } });

  it('orders by subject, title, bookId and continues after the cursor book', async () => {
    const { service, findMany } = serviceWith([row('3'), row('4'), row('5')]);
    const page = await service.listTextbooks({ ...base, limit: 2, cursor: '2' });
    expect(findMany.mock.calls[0][0]).toMatchObject({
      orderBy: [{ subjectName: 'asc' }, { title: 'asc' }, { bookId: 'asc' }],
      cursor: { bookId: '2' },
      skip: 1,
      take: 3,
    });
    expect(page).toEqual({
      items: [
        { bookId: '3', chapterCount: 2 },
        { bookId: '4', chapterCount: 2 },
      ],
      nextCursor: '4',
    });
  });

  it('counts only clean chapters and ends with a null cursor', async () => {
    const { service, findMany } = serviceWith([row('1')]);
    expect(await service.listTextbooks({ ...base, limit: 2 })).toMatchObject({ nextCursor: null });
    expect(findMany.mock.calls[0][0].select._count).toEqual({
      select: { chapters: { where: { needsReview: false } } },
    });
    expect(findMany.mock.calls[0][0]).not.toHaveProperty('cursor');
  });

  it('refuses an unknown cursor with 400', async () => {
    const { service } = serviceWith([], false);
    await expect(service.listTextbooks({ ...base, limit: 2, cursor: '999' })).rejects.toMatchObject(
      {
        status: 400,
      },
    );
  });
});
