/**
 * School profile, mediums and school syllabus over HTTP (docs/api/school-syllabus.md):
 * - profile rules, mediums (sole medium goes to every section, 409 medium_in_use)
 * - catalogue suggestions: Maharashtra state board only, semi-English Mathematics and Science
 *   from English books, ranked by subject name
 * - import copies clean chapters only, byte for byte; replace rule; reorder; edits; audit logs
 * - permissions per role, isolation between two schools, students see published syllabi only
 * Catalogue fixture books use ids TS2001-TS2005 (grade 8) and are removed afterwards.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0d1-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  admin: id('a2'),
  vp: id('a3'),
  teacher: id('a4'),
  student: id('a5'),
  parent: id('a6'),
  student2: id('a7'),
  adminB: id('b1'),
};
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const MATH = id('c5');
const HISTORY = id('c6');
const SOCIAL = id('c7');
const SCIENCE = id('c8');
const STUDENT = id('d1');
const STUDENT2 = id('d2');
const YEAR_B = id('e1');
const CLASS_8B = id('e2');
const MATH_B = id('e3');
const BOOKS = ['TS2001', 'TS2002', 'TS2003', 'TS2004', 'TS2005', 'TS2006', 'TS2007'];
// A zero-width joiner and an en dash: any normalization or re-encoding would change these.
const ZWJ_TITLE = 'भौतिकशास्त्र‍ भाग – १';

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth = {} as Record<keyof typeof U, string>;

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U, school = SCHOOL_A) => {
  const url = (path: string) => `/v1/schools/${school}${path}`;
  const a = auth[who];
  return {
    get: (path: string) => http().get(url(path)).set('Authorization', a),
    post: (path: string, body: object = {}) =>
      http().post(url(path)).set('Authorization', a).send(body),
    put: (path: string, body: object) => http().put(url(path)).set('Authorization', a).send(body),
    patch: (path: string, body: object) =>
      http().patch(url(path)).set('Authorization', a).send(body),
    delete: (path: string) => http().delete(url(path)).set('Authorization', a),
  };
};
async function auditCount(action: string, school = SCHOOL_A): Promise<number> {
  const { rows } = await owner.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM audit_logs WHERE school_id = $1 AND action = $2`,
    [school, action],
  );
  return rows[0]!.n;
}
const sectionMedium = async (sectionId: string) =>
  (
    await owner.query<{ m: string | null }>(
      `SELECT school_medium_id AS m FROM sections WHERE id = $1`,
      [sectionId],
    )
  ).rows[0]!.m;

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`DELETE FROM curriculum_textbooks WHERE book_id = ANY($1)`, [BOOKS]);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9501', now()),
      ('${SCHOOL_B}', 'School B', 'sch9502', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Principal', now()), ('${U.admin}', 'Admin', now()),
      ('${U.vp}', 'VP', now()), ('${U.teacher}', 'Teacher', now()),
      ('${U.student}', 'Student', now()), ('${U.parent}', 'Parent', now()),
      ('${U.student2}', 'Student Two', now()), ('${U.adminB}', 'Admin B', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL_A, U.principal, 'principal')},
      ${member(SCHOOL_A, U.admin, 'school_admin')},
      ${member(SCHOOL_A, U.vp, 'vice_principal')},
      ${member(SCHOOL_A, U.teacher, 'teacher')},
      ${member(SCHOOL_A, U.student, 'student')},
      ${member(SCHOOL_A, U.student2, 'student')},
      ${member(SCHOOL_A, U.parent, 'parent')},
      ${member(SCHOOL_B, U.adminB, 'principal')}; -- B's setup writer (direct writes are Principal-only)
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL_A}', '2026-27', '2026-04-01', '2027-03-31', 'active', now()),
      ('${YEAR_B}', '${SCHOOL_B}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL_A}', 'Class 8', 8, now()),
      ('${CLASS_8B}', '${SCHOOL_B}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'B', now());
    INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
      ('${MATH}', '${SCHOOL_A}', 'Mathematics', 'MATH', now()),
      ('${HISTORY}', '${SCHOOL_A}', 'History', 'HIST', now()),
      ('${SOCIAL}', '${SCHOOL_A}', 'Social Science', 'SST', now()),
      ('${SCIENCE}', '${SCHOOL_A}', 'Science', 'SCI', now()),
      ('${MATH_B}', '${SCHOOL_B}', 'Mathematics', 'MATH', now());
    INSERT INTO class_subjects (id, school_id, class_id, subject_id) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${CLASS_8}', '${MATH}'),
      (gen_random_uuid(), '${SCHOOL_A}', '${CLASS_8}', '${HISTORY}'),
      (gen_random_uuid(), '${SCHOOL_A}', '${CLASS_8}', '${SOCIAL}'),
      (gen_random_uuid(), '${SCHOOL_A}', '${CLASS_8}', '${SCIENCE}'),
      (gen_random_uuid(), '${SCHOOL_B}', '${CLASS_8B}', '${MATH_B}');
    INSERT INTO students (id, school_id, user_id, full_name, admission_number, status, updated_at) VALUES
      ('${STUDENT}', '${SCHOOL_A}', '${U.student}', 'Student', 'ADM-1', 'active', now()),
      ('${STUDENT2}', '${SCHOOL_A}', '${U.student2}', 'Student Two', 'ADM-2', 'admitted', now());
    INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
        started_on, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${STUDENT}', '${YEAR}', '${S8A}', '2026-04-01', now());
    INSERT INTO curriculum_textbooks (book_id, board_code, academic_year, curriculum_framework,
        stage, grade, streams, medium, subject_name, subject_name_original, subject_category,
        title, source_url, has_chapters) VALUES
      ('TS2001', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'Marathi', 'Mathematics',
       'गणित', 'Mathematics', 'गणित', 'https://books.ebalbharati.in/pdfs/TS2001.pdf', true),
      ('TS2002', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'English', 'Mathematics',
       'Mathematics', 'Mathematics', 'Mathematics', 'https://books.ebalbharati.in/pdfs/TS2002.pdf', true),
      ('TS2003', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'Marathi', 'History',
       'इतिहास', 'History', 'इतिहास', 'https://books.ebalbharati.in/pdfs/TS2003.pdf', false),
      ('TS2004', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'English', 'General Science',
       'General Science', 'Science', 'General Science', 'https://books.ebalbharati.in/pdfs/TS2004.pdf', true),
      ('TS2005', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'Marathi', 'General Science',
       'सामान्य विज्ञान', 'Science', 'सामान्य विज्ञान', 'https://books.ebalbharati.in/pdfs/TS2005.pdf', true),
      ('TS2006', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'Marathi', 'Geography',
       'भूगोल', 'Social Science', 'भूगोल', 'https://books.ebalbharati.in/pdfs/TS2006.pdf', true),
      ('TS2007', 'MSBSHSE', '2026-27', 'NCF', 'Middle', 8, '{General}', 'English', 'History and Civics',
       'History and Civics', 'Social Science', 'History and Civics', 'https://books.ebalbharati.in/pdfs/TS2007.pdf', true);
  `);
  await owner.query(
    `INSERT INTO curriculum_chapters (id, book_id, sort_order, section, chapter_no, title, subtopics,
        needs_review, review_reason) VALUES
      ('0192f0d1-0000-5000-8000-000000000003', 'TS2001', 3, 'भाग - 1', '2', $1, 'वेग, त्वरण', false, NULL),
      ('0192f0d1-0000-5000-8000-000000000001', 'TS2001', 1, 'भाग - 1', '1', 'संख्या', NULL, false, NULL),
      ('0192f0d1-0000-5000-8000-000000000002', 'TS2001', 2, NULL, NULL, 'ÃÂ¤ garbled', NULL, true, 'garbled_text'),
      ('0192f0d1-0000-5000-8000-000000000004', 'TS2002', 1, NULL, '1', 'Rational Numbers', NULL, false, NULL),
      ('0192f0d1-0000-5000-8000-000000000005', 'TS2002', 2, NULL, '2', 'Parallel Lines', NULL, false, NULL),
      ('0192f0d1-0000-5000-8000-000000000006', 'TS2004', 1, NULL, '1', 'Living World', NULL, true, 'too_long')`,
    [ZWJ_TITLE],
  );
  prisma = appPrisma(6);
  app = await createTestApp(prisma);
  for (const k of Object.keys(U) as (keyof typeof U)[]) {
    auth[k] = await bearer(app, U[k]);
  }
});

afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  if (owner) {
    await truncateTenantData(owner);
    await owner.query(`DELETE FROM curriculum_textbooks WHERE book_id = ANY($1)`, [BOOKS]);
    await owner.end();
  }
});

describe('school profile', () => {
  it('starts empty, saves for the Principal (not the Admin), is audited', async () => {
    expect((await as('teacher').get('/profile').expect(200)).body).toEqual({
      board: null,
      boardState: null,
      boardOther: null,
      minorityStatus: null,
      minorityDetail: null,
    });
    const saved = await as('principal')
      .put('/profile', {
        board: 'state_board',
        boardState: 'Maharashtra',
        minorityStatus: 'linguistic',
        minorityDetail: 'Gujarati',
      })
      .expect(200);
    expect(saved.body).toMatchObject({ board: 'state_board', minorityDetail: 'Gujarati' });
    await as('admin').put('/profile', { board: 'cbse', minorityStatus: 'none' }).expect(403);
    expect(await auditCount('school.profile_updated')).toBe(1);
  });

  it('refuses invalid combinations and other roles', async () => {
    const bad = await as('principal').put('/profile', { board: 'other', minorityStatus: 'none' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('invalid_profile');
    await as('teacher').put('/profile', { board: 'cbse', minorityStatus: 'none' }).expect(403);
    await as('vp').put('/profile', { board: 'cbse', minorityStatus: 'none' }).expect(403);
    await as('adminB', SCHOOL_A).get('/profile').expect(404);
  });
});

let semiMarathi: string;
let marathi: string;
let punjabi: string;

describe('mediums', () => {
  it('gives the first (only) medium to every section, audited', async () => {
    const res = await as('principal')
      .post('/mediums', { languageCode: 'marathi', semiEnglish: true })
      .expect(201);
    semiMarathi = res.body.id;
    expect(res.body).toMatchObject({ languageCode: 'marathi', semiEnglish: true, sectionCount: 2 });
    expect(await sectionMedium(S8A)).toBe(semiMarathi);
    expect(await sectionMedium(S8B)).toBe(semiMarathi);
    expect(await auditCount('academics.medium_added')).toBe(1);
  });

  it('a new section gets the only medium automatically', async () => {
    const res = await as('principal')
      .post('/sections', { academicYearId: YEAR, classId: CLASS_8, name: 'C' })
      .expect(201);
    expect(res.body.schoolMediumId).toBe(semiMarathi);
  });

  it('refuses semi-English English, a duplicate, an unknown language, a teacher', async () => {
    const en = await as('principal').post('/mediums', {
      languageCode: 'english',
      semiEnglish: true,
    });
    expect([en.status, en.body.error.code]).toEqual([400, 'invalid_medium']);
    await as('principal')
      .post('/mediums', { languageCode: 'marathi', semiEnglish: true })
      .expect(409);
    await as('principal').post('/mediums', { languageCode: 'klingon' }).expect(400);
    await as('teacher').post('/mediums', { languageCode: 'hindi' }).expect(403);
  });

  it('with two mediums, sections keep theirs; PATCH moves one', async () => {
    marathi = (await as('principal').post('/mediums', { languageCode: 'marathi' }).expect(201)).body
      .id;
    punjabi = (await as('principal').post('/mediums', { languageCode: 'punjabi' }).expect(201)).body
      .id;
    const c = await as('principal')
      .post('/sections', { academicYearId: YEAR, classId: CLASS_8, name: 'D' })
      .expect(201);
    expect(c.body.schoolMediumId).toBeNull();
    const moved = await as('principal')
      .patch(`/sections/${S8B}`, { schoolMediumId: marathi })
      .expect(200);
    expect(moved.body.schoolMediumId).toBe(marathi);
    const list = await as('teacher').get('/mediums').expect(200);
    expect(list.body.items.map((m: { id: string }) => m.id)).toEqual([
      semiMarathi,
      marathi,
      punjabi,
    ]);
  });

  it("refuses another school's medium on a section", async () => {
    const b = await as('adminB', SCHOOL_B).post('/mediums', { languageCode: 'hindi' }).expect(201);
    const res = await as('principal').patch(`/sections/${S8B}`, { schoolMediumId: b.body.id });
    expect(res.status).toBe(400);
    await as('principal').delete(`/mediums/${b.body.id}`).expect(404);
  });

  it('409 medium_in_use while a section uses it; removes an unused one, audited', async () => {
    const res = await as('principal').delete(`/mediums/${marathi}`);
    expect([res.status, res.body.error.code]).toEqual([409, 'medium_in_use']);
    const extra = await as('principal').post('/mediums', { languageCode: 'urdu' }).expect(201);
    await as('principal').delete(`/mediums/${extra.body.id}`).expect(204);
    expect(await auditCount('academics.medium_removed')).toBe(1);
  });
});

describe('suggestions', () => {
  const ids = (body: { items: { bookId: string }[] }) => body.items.map((b) => b.bookId);
  const q = (subjectId: string, mediumId: string) =>
    `/syllabus-suggestions?classId=${CLASS_8}&subjectId=${subjectId}&schoolMediumId=${mediumId}`;

  const matches = (body: { items: { bookId: string; match: boolean }[] }) =>
    body.items.map((b) => [b.bookId, b.match]);

  it('semi-English Mathematics: English books only, the exact match first and marked', async () => {
    const res = await as('teacher').get(q(MATH, semiMarathi)).expect(200);
    expect(res.body.reason).toBeNull();
    expect(matches(res.body)).toEqual([
      ['TS2002', true],
      ['TS2004', false],
      ['TS2007', false],
    ]);
    expect(res.body.items[0]).toMatchObject({ medium: 'English', chapterCount: 2 });
    expect(res.body.items[1]).toMatchObject({ bookId: 'TS2004', chapterCount: 0 });
  });

  it('semi-English Science: English books, the alias "General Science" marked', async () => {
    const res = await as('admin').get(q(SCIENCE, semiMarathi)).expect(200);
    expect(matches(res.body)).toEqual([
      ['TS2004', true],
      ['TS2007', false],
      ['TS2002', false],
    ]);
  });

  it('semi-English Social Science: base-language books only, History and Geography first', async () => {
    const res = await as('admin').get(q(SOCIAL, semiMarathi)).expect(200);
    expect(matches(res.body)).toEqual([
      ['TS2006', true],
      ['TS2003', true],
      ['TS2005', false],
      ['TS2001', false],
    ]);
    expect(res.body.items.every((b: { medium: string }) => b.medium === 'Marathi')).toBe(true);
  });

  it('plain Marathi: Marathi books only, ranked by the school subject name', async () => {
    expect(matches((await as('admin').get(q(MATH, marathi)).expect(200)).body)).toEqual([
      ['TS2001', true],
      ['TS2005', false],
      ['TS2006', false],
      ['TS2003', false],
    ]);
    expect(ids((await as('admin').get(q(HISTORY, marathi)).expect(200)).body)).toEqual([
      'TS2003',
      'TS2005',
      'TS2006',
      'TS2001',
    ]);
  });

  it('a medium without catalogue books: no_books_for_medium', async () => {
    const res = await as('admin').get(q(MATH, punjabi)).expect(200);
    expect(res.body).toEqual({ reason: 'no_books_for_medium', items: [] });
  });

  it('a board without catalogue: board_not_supported', async () => {
    const m = await as('adminB', SCHOOL_B).get('/mediums').expect(200);
    await as('adminB', SCHOOL_B)
      .put('/profile', { board: 'cbse', minorityStatus: 'none' })
      .expect(200);
    const res = await as('adminB', SCHOOL_B)
      .get(
        `/syllabus-suggestions?classId=${CLASS_8B}&subjectId=${MATH_B}&schoolMediumId=${m.body.items[0].id}`,
      )
      .expect(200);
    expect(res.body).toEqual({ reason: 'board_not_supported', items: [] });
  });

  it('a subject the class does not have: 400 subject_not_in_class', async () => {
    const res = await as('admin').get(
      `/syllabus-suggestions?classId=${CLASS_8}&subjectId=${MATH_B}&schoolMediumId=${marathi}`,
    );
    expect([res.status, res.body.error.code]).toEqual([400, 'subject_not_in_class']);
  });
});

let syllabusId: string;

describe('syllabus', () => {
  it('creates a draft; one per class subject, medium and year; teachers cannot', async () => {
    const body = {
      academicYearId: YEAR,
      classId: CLASS_8,
      subjectId: MATH,
      schoolMediumId: marathi,
    };
    await as('teacher').post('/syllabi', body).expect(403);
    const res = await as('admin').post('/syllabi', body).expect(201);
    syllabusId = res.body.id;
    expect(res.body).toMatchObject({ status: 'draft', publishedAt: null, chapters: [] });
    await as('principal').post('/syllabi', body).expect(409);
    expect(await auditCount('syllabus.created')).toBe(1);
  });

  it('import copies only clean chapters, text byte for byte, in order', async () => {
    const res = await as('admin')
      .post(`/syllabi/${syllabusId}/import`, { bookId: 'TS2001' })
      .expect(200);
    expect(res.body.sourceBookId).toBe('TS2001');
    expect(res.body.sourceBook).toMatchObject({ title: 'गणित', chapterCount: 2 });
    expect(
      res.body.chapters.map((c: Record<string, unknown>) => [
        c.sortOrder,
        c.section,
        c.chapterNo,
        c.title,
        c.topics,
        c.sourceChapterId,
      ]),
    ).toEqual([
      [1, 'भाग - 1', '1', 'संख्या', [], '0192f0d1-0000-5000-8000-000000000001'],
      [2, 'भाग - 1', '2', ZWJ_TITLE, ['वेग', 'त्वरण'], '0192f0d1-0000-5000-8000-000000000003'],
    ]);
    const { rows } = await owner.query<{ t: string }>(
      `SELECT encode(convert_to(title, 'UTF8'), 'hex') AS t FROM syllabus_chapters
       WHERE syllabus_id = $1 AND sort_order = 2`,
      [syllabusId],
    );
    expect(rows[0]!.t).toBe(Buffer.from(ZWJ_TITLE, 'utf8').toString('hex'));
    expect(await auditCount('syllabus.imported')).toBe(1);
  });

  it('409 syllabus_has_chapters unless replace; replace swaps them', async () => {
    const res = await as('admin').post(`/syllabi/${syllabusId}/import`, { bookId: 'TS2002' });
    expect([res.status, res.body.error.code]).toEqual([409, 'syllabus_has_chapters']);
    const replaced = await as('admin')
      .post(`/syllabi/${syllabusId}/import`, { bookId: 'TS2002', replace: true })
      .expect(200);
    expect(replaced.body.chapters.map((c: { title: string }) => c.title)).toEqual([
      'Rational Numbers',
      'Parallel Lines',
    ]);
    await as('admin').post(`/syllabi/${syllabusId}/import`, { bookId: 'NOPE' }).expect(404);
  });

  it('a book with no readable chapters still records its title and PDF link', async () => {
    const res = await as('admin')
      .post('/syllabi', {
        academicYearId: YEAR,
        classId: CLASS_8,
        subjectId: HISTORY,
        schoolMediumId: marathi,
      })
      .expect(201);
    const imported = await as('admin')
      .post(`/syllabi/${res.body.id}/import`, { bookId: 'TS2003' })
      .expect(200);
    expect(imported.body.chapters).toEqual([]);
    expect(imported.body.sourceBook).toMatchObject({
      bookId: 'TS2003',
      sourceUrl: 'https://books.ebalbharati.in/pdfs/TS2003.pdf',
      chapterCount: 0,
    });
    const publish = await as('principal').post(`/syllabi/${res.body.id}/publish`);
    expect([publish.status, publish.body.error.code]).toEqual([400, 'syllabus_empty']);
  });

  it('adds, renames, deletes and reorders chapters, each audited', async () => {
    const added = await as('admin')
      .post(`/syllabi/${syllabusId}/chapters`, { title: '  Squares  ', chapterNo: '3' })
      .expect(201);
    expect(added.body).toMatchObject({
      title: 'Squares',
      sortOrder: 3,
      sourceChapterId: null,
      topics: [],
    });
    const withTopics = await as('admin')
      .patch(`/syllabi/${syllabusId}/chapters/${added.body.id}`, {
        topics: ['  Squares ', '', 'Square roots'],
      })
      .expect(200);
    expect(withTopics.body.topics).toEqual(['Squares', 'Square roots']);
    const kept = await as('admin')
      .patch(`/syllabi/${syllabusId}/chapters/${added.body.id}`, { chapterNo: '3' })
      .expect(200);
    expect(kept.body.topics).toEqual(['Squares', 'Square roots']);
    for (const topics of ['a, b', [1], Array.from({ length: 101 }, () => 'x'), ['y'.repeat(301)]]) {
      await as('admin')
        .patch(`/syllabi/${syllabusId}/chapters/${added.body.id}`, { topics })
        .expect(400);
    }
    const renamed = await as('principal')
      .patch(`/syllabi/${syllabusId}/chapters/${added.body.id}`, { title: 'Squares and roots' })
      .expect(200);
    expect(renamed.body.title).toBe('Squares and roots');
    await as('teacher')
      .patch(`/syllabi/${syllabusId}/chapters/${added.body.id}`, { title: 'x' })
      .expect(403);
    await as('admin')
      .patch(`/syllabi/${syllabusId}/chapters/${added.body.id}`, { title: '' })
      .expect(400);

    const before = (await as('admin').get(`/syllabi/${syllabusId}`).expect(200)).body.chapters as {
      id: string;
    }[];
    const order = [before[2]!.id, before[0]!.id, before[1]!.id];
    const res = await as('admin')
      .put(`/syllabi/${syllabusId}/chapters/order`, { chapterIds: order })
      .expect(200);
    expect(
      res.body.chapters.map((c: { id: string; sortOrder: number }) => [c.id, c.sortOrder]),
    ).toEqual([
      [order[0], 1],
      [order[1], 2],
      [order[2], 3],
    ]);
    const partial = await as('admin').put(`/syllabi/${syllabusId}/chapters/order`, {
      chapterIds: order.slice(1),
    });
    expect([partial.status, partial.body.error.code]).toEqual([400, 'invalid_order']);

    await as('admin').delete(`/syllabi/${syllabusId}/chapters/${order[2]}`).expect(204);
    await as('admin').delete(`/syllabi/${syllabusId}/chapters/${order[2]}`).expect(404);
    const after = await as('teacher').get(`/syllabi/${syllabusId}`).expect(200);
    expect(after.body.chapters).toHaveLength(2);
    // Updates: topics, chapter number, rename (failed requests are not audited).
    for (const [action, n] of [
      ['syllabus.chapter_added', 1],
      ['syllabus.chapter_updated', 3],
      ['syllabus.chapters_reordered', 1],
      ['syllabus.chapter_deleted', 1],
    ] as const) {
      expect(await auditCount(action), action).toBe(n);
    }
  });

  it('lists by year, class and medium with chapter counts', async () => {
    const res = await as('teacher')
      .get(`/syllabi?academicYearId=${YEAR}&classId=${CLASS_8}&schoolMediumId=${marathi}`)
      .expect(200);
    expect(
      res.body.items.map((s: { subjectName: string; chapterCount: number }) => [
        s.subjectName,
        s.chapterCount,
      ]),
    ).toEqual([
      ['History', 0],
      ['Mathematics', 2],
    ]);
    expect(
      (await as('teacher').get(`/syllabi?schoolMediumId=${semiMarathi}`).expect(200)).body.items,
    ).toEqual([]);
  });
});

describe('students see published syllabi only', () => {
  it('nothing published yet: none_published', async () => {
    // The student is in 8-A (semi-English Marathi); give 8-A the Marathi syllabus medium.
    await as('principal').patch(`/sections/${S8A}`, { schoolMediumId: marathi }).expect(200);
    expect((await as('student').get('/my-syllabi').expect(200)).body).toEqual({
      reason: 'none_published',
      items: [],
    });
  });

  it('published: the student reads chapters; draft ones stay hidden', async () => {
    await as('principal').post(`/syllabi/${syllabusId}/publish`).expect(200);
    expect(await auditCount('syllabus.published')).toBe(1);
    const res = await as('student').get('/my-syllabi').expect(200);
    expect(res.body.reason).toBeNull();
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({ subjectName: 'Mathematics', subjectCode: 'MATH' });
    expect(res.body.items[0].chapters.map((c: { title: string }) => c.title)).toHaveLength(2);
    expect(res.body.items[0].chapters[0]).not.toHaveProperty('sourceChapterId');
  });

  it('unpublished again: hidden', async () => {
    await as('principal').post(`/syllabi/${syllabusId}/unpublish`).expect(200);
    expect((await as('student').get('/my-syllabi').expect(200)).body.reason).toBe('none_published');
    await as('principal').post(`/syllabi/${syllabusId}/publish`).expect(200);
  });

  it('other callers: reasons, never another student', async () => {
    expect((await as('student2').get('/my-syllabi').expect(200)).body.reason).toBe('not_enrolled');
    expect((await as('parent').get('/my-syllabi').expect(200)).body.reason).toBe('not_a_student');
    await as('teacher').get('/my-syllabi').expect(403);
    await as('student').get('/syllabi').expect(403);
    await as('student').get(`/syllabi/${syllabusId}`).expect(403);
  });
});

describe('isolation between schools', () => {
  it("another school's Admin gets 404 for every syllabus route", async () => {
    const b = as('adminB', SCHOOL_A);
    await b.get(`/syllabi/${syllabusId}`).expect(404);
    await b.get('/syllabi').expect(404);
    await b.post(`/syllabi/${syllabusId}/publish`).expect(404);
    await b.delete(`/syllabi/${syllabusId}`).expect(404);
  });

  it("inside their own school the other school's syllabus does not exist", async () => {
    const b = as('adminB', SCHOOL_B);
    await b.get(`/syllabi/${syllabusId}`).expect(404);
    await b.post(`/syllabi/${syllabusId}/chapters`, { title: 'x' }).expect(404);
    await b.put(`/syllabi/${syllabusId}/chapters/order`, { chapterIds: [] }).expect(404);
    await b.delete(`/syllabi/${syllabusId}`).expect(404);
    expect((await b.get('/syllabi').expect(200)).body.items).toEqual([]);
    expect((await as('admin').get(`/syllabi/${syllabusId}`).expect(200)).body.id).toBe(syllabusId);
  });
});

describe('medium removal and delete', () => {
  it('409 while a syllabus uses the medium; delete the syllabus, audited', async () => {
    await as('principal').patch(`/sections/${S8A}`, { schoolMediumId: semiMarathi }).expect(200);
    await as('principal').patch(`/sections/${S8B}`, { schoolMediumId: semiMarathi }).expect(200);
    const res = await as('principal').delete(`/mediums/${marathi}`);
    expect([res.status, res.body.error.code]).toEqual([409, 'medium_in_use']);
    const list = await as('admin').get(`/syllabi?schoolMediumId=${marathi}`).expect(200);
    // A published syllabus is unpublished first; drafts are deleted directly (also by the Admin).
    const gone = await as('admin').delete(`/syllabi/${syllabusId}`);
    expect([gone.status, gone.body.error.code]).toEqual([409, 'syllabus_published']);
    await as('principal').post(`/syllabi/${syllabusId}/unpublish`).expect(200);
    for (const s of list.body.items as { id: string }[]) {
      await as('admin').delete(`/syllabi/${s.id}`).expect(204);
    }
    expect(await auditCount('syllabus.deleted')).toBe(2);
    const { rows } = await owner.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM syllabus_chapters WHERE syllabus_id = $1`,
      [syllabusId],
    );
    expect(rows[0]!.n).toBe(0);
    await as('principal').delete(`/mediums/${marathi}`).expect(204);
  });
});
