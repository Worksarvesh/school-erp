/**
 * GET /v1/curriculum: read-only textbook catalogue (global reference tables, no school_id).
 * Fixture books use ids TC1001-TC1003 (grade 11) and are removed afterwards; no real CSV data.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const USER = '0192f0aa-0000-7000-8000-000000000001';
const BASE = '/v1/curriculum';
const BOOKS = ['TC1001', 'TC1002', 'TC1003'];
// A zero-width joiner and an en dash: any Unicode normalization or re-encoding would change these.
const PHYSICS_TITLE = 'भौतिकशास्त्र‍ भाग – १';
const TAMIL_TITLE = 'ஆங்கிலம் – இளநிலை';

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
let token: string;
const get = (path: string) => request(app.getHttpServer()).get(path).set('Authorization', token);
const ids = (body: { items: { bookId: string }[] }) => body.items.map((b) => b.bookId);

const physics = {
  bookId: 'TC1001',
  boardCode: 'MSBSHSE',
  academicYear: '2026-27',
  grade: 11,
  stage: 'Secondary',
  streams: ['Science'],
  medium: 'Marathi',
  subjectCode: '54',
  subjectName: 'Physics',
  subjectCategory: 'Science',
  title: PHYSICS_TITLE,
  theoryMarks: 70,
  marksWithOptions: 100,
  hasPractical: true,
  sourceUrl: 'https://books.ebalbharati.in/pdfs/TC1001.pdf',
};

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`DELETE FROM curriculum_textbooks WHERE book_id = ANY($1)`, [BOOKS]);
  await owner.query(
    `INSERT INTO users (id, full_name, updated_at) VALUES ($1, 'Curriculum User', now())`,
    [USER],
  );
  await owner.query(
    `INSERT INTO curriculum_textbooks (book_id, board_code, academic_year, curriculum_framework,
        stage, grade, streams, medium, subject_code, subject_name, subject_name_original,
        subject_category, title, theory_marks, marks_with_options, has_practical,
        learning_outcomes, source_url, has_chapters) VALUES
      ('TC1001', 'MSBSHSE', '2026-27', 'NCF 2023', 'Secondary', 11, '{Science}', 'Marathi', '54',
       'Physics', 'भौतिकशास्त्र', 'Science', $1, 70, 100, true, 'गती समजते.',
       'https://books.ebalbharati.in/pdfs/TC1001.pdf', true),
      ('TC1002', 'MSBSHSE', '2026-27', 'NCF 2023', 'Secondary', 11, '{Common}', 'Tamil', NULL,
       'English', 'ஆங்கிலம்', 'Languages', $2, NULL, NULL, NULL, NULL,
       'https://books.ebalbharati.in/pdfs/TC1002.pdf', true),
      ('TC1003', 'MSBSHSE', '2026-27', 'NCF 2023', 'Secondary', 11, '{Arts}', 'Marathi', NULL,
       'History', 'इतिहास', 'History', 'इतिहास', NULL, NULL, false, NULL,
       'https://books.ebalbharati.in/pdfs/TC1003.pdf', false)`,
    [PHYSICS_TITLE, TAMIL_TITLE],
  );
  await owner.query(`
    INSERT INTO curriculum_chapters (id, book_id, sort_order, section, chapter_no, title, subtopics,
        needs_review, review_reason) VALUES
      ('0192f0aa-0000-5000-8000-000000000003', 'TC1001', 3, 'भाग - 1', '2', 'प्रकाश', NULL, false, NULL),
      ('0192f0aa-0000-5000-8000-000000000001', 'TC1001', 1, 'भाग - 1', '1', 'गती', 'वेग, त्वरण', false, NULL),
      ('0192f0aa-0000-5000-8000-000000000002', 'TC1001', 2, NULL, NULL, 'ÃÂ¤ garbled', NULL, true, 'garbled_text'),
      ('0192f0aa-0000-5000-8000-000000000004', 'TC1002', 1, NULL, '1', 'அறிமுகம்', NULL, false, NULL),
      ('0192f0aa-0000-5000-8000-000000000005', 'TC1002', 2, NULL, '2', 'too long chapter', NULL, true, 'too_long')`);
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
  token = await bearer(app, USER);
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await owner.query(`DELETE FROM curriculum_textbooks WHERE book_id = ANY($1)`, [BOOKS]);
  await truncateTenantData(owner);
  await owner.end();
});

describe('GET /v1/curriculum', () => {
  it('needs a signed-in user on every route', async () => {
    for (const path of [
      `${BASE}/textbooks?grade=11`,
      `${BASE}/textbooks/TC1001`,
      `${BASE}/subjects?grade=11`,
    ]) {
      await request(app.getHttpServer()).get(path).expect(401);
    }
  });

  it('lists textbooks by subject, title, bookId with clean chapter counts', async () => {
    const res = await get(`${BASE}/textbooks?grade=11`).expect(200);
    expect(ids(res.body)).toEqual(['TC1002', 'TC1003', 'TC1001']); // English, History, Physics
    expect(res.body.items[2]).toEqual({ ...physics, chapterCount: 2 });
    expect(res.body.items.map((b: { chapterCount: number }) => b.chapterCount)).toEqual([1, 0, 2]);
    expect(res.body.nextCursor).toBeNull();
  });

  it('filters by medium, exact subject name and stream (plus Common)', async () => {
    expect(ids((await get(`${BASE}/textbooks?grade=11&medium=Tamil`).expect(200)).body)).toEqual([
      'TC1002',
    ]);
    expect(
      ids((await get(`${BASE}/textbooks?grade=11&subjectName=History`).expect(200)).body),
    ).toEqual(['TC1003']);
    expect(
      ids((await get(`${BASE}/textbooks?grade=11&subjectName=history`).expect(200)).body),
    ).toEqual([]);
    expect(ids((await get(`${BASE}/textbooks?grade=11&stream=Science`).expect(200)).body)).toEqual([
      'TC1002',
      'TC1001',
    ]);
    expect(ids((await get(`${BASE}/textbooks?grade=11&stream=Arts`).expect(200)).body)).toEqual([
      'TC1002',
      'TC1003',
    ]);
    expect(ids((await get(`${BASE}/textbooks?grade=12`).expect(200)).body)).toEqual([]);
    expect(
      ids((await get(`${BASE}/textbooks?grade=11&academicYear=2025-26`).expect(200)).body),
    ).toEqual([]);
  });

  it('pages with the cursor through every book exactly once', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const query: string = cursor === null ? '' : `&cursor=${cursor}`;
      const res = await get(`${BASE}/textbooks?grade=11&limit=1${query}`).expect(200);
      expect(res.body.items).toHaveLength(1);
      seen.push(...ids(res.body));
      cursor = res.body.nextCursor;
    } while (cursor !== null);
    expect(seen).toEqual(['TC1002', 'TC1003', 'TC1001']);
  });

  it('returns one textbook with only clean chapters, in order, titles byte for byte', async () => {
    const res = await get(`${BASE}/textbooks/TC1001`).expect(200);
    expect(res.body).toEqual({
      ...physics,
      curriculumFramework: 'NCF 2023',
      learningOutcomes: 'गती समजते.',
      chapters: [
        {
          id: '0192f0aa-0000-5000-8000-000000000001',
          sortOrder: 1,
          section: 'भाग - 1',
          chapterNo: '1',
          title: 'गती',
          subtopics: 'वेग, त्वरण',
        },
        {
          id: '0192f0aa-0000-5000-8000-000000000003',
          sortOrder: 3,
          section: 'भाग - 1',
          chapterNo: '2',
          title: 'प्रकाश',
          subtopics: null,
        },
      ],
    });
    expect(Buffer.from(res.body.title)).toEqual(Buffer.from(PHYSICS_TITLE));
    const tamil = await get(`${BASE}/textbooks/TC1002`).expect(200);
    expect(Buffer.from(tamil.body.title)).toEqual(Buffer.from(TAMIL_TITLE));
    expect(tamil.body.chapters.map((c: { title: string }) => c.title)).toEqual(['அறிமுகம்']);
  });

  it('a textbook without chapters has an empty list', async () => {
    const res = await get(`${BASE}/textbooks/TC1003`).expect(200);
    expect(res.body.chapters).toEqual([]);
  });

  it('never returns needs_review chapters or review_reason', async () => {
    const bodies = [
      (await get(`${BASE}/textbooks?grade=11`)).text,
      (await get(`${BASE}/textbooks/TC1001`)).text,
      (await get(`${BASE}/textbooks/TC1002`)).text,
      (await get(`${BASE}/subjects?grade=11`)).text,
    ].join('\n');
    for (const hidden of [
      'garbled',
      'too long chapter',
      'review',
      'Review',
      '000000000002',
      '000000000005',
    ]) {
      expect(bodies).not.toContain(hidden);
    }
  });

  it('lists the subjects of a grade by category, then name', async () => {
    const res = await get(`${BASE}/subjects?grade=11`).expect(200);
    expect(res.body).toEqual({
      items: [
        { subjectName: 'History', subjectCategory: 'History', textbookCount: 1 },
        { subjectName: 'English', subjectCategory: 'Languages', textbookCount: 1 },
        { subjectName: 'Physics', subjectCategory: 'Science', textbookCount: 1 },
      ],
    });
    const science = await get(`${BASE}/subjects?grade=11&medium=Marathi&stream=Science`).expect(
      200,
    );
    expect(science.body.items).toEqual([
      { subjectName: 'Physics', subjectCategory: 'Science', textbookCount: 1 },
    ]);
  });

  it('404 for an unknown textbook', async () => {
    const res = await get(`${BASE}/textbooks/NOPE404`).expect(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it('400 validation_failed for bad filters and an unknown cursor', async () => {
    for (const path of [
      `${BASE}/textbooks`,
      `${BASE}/textbooks?grade=13`,
      `${BASE}/textbooks?grade=11&medium=French`,
      `${BASE}/textbooks?grade=11&stream=science`,
      `${BASE}/textbooks?grade=11&limit=101`,
      `${BASE}/textbooks?grade=11&cursor=UNKNOWN1`,
      `${BASE}/subjects`,
      `${BASE}/subjects?grade=0`,
    ]) {
      const res = await get(path);
      expect(res.status, path).toBe(400);
      expect(res.body.error.code, path).toBe('validation_failed');
    }
  });
});
