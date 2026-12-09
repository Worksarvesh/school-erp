/**
 * Exams and marks over HTTP (docs/api/7b-exams-marks.md):
 * - Admin, VP or Principal create exams; teachers cannot
 * - a teacher enters marks only for a class and subject the timetable gives them
 * - drafts may be partial; submitting is final and needs every student
 * - only the Admin corrects a submitted sheet, and it is audited
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c8-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL = id('a');
const U = { admin: id('a2'), t1: id('a3'), t2: id('a4'), principal: id('a5') };
const STAFF = { t1: id('d1'), t2: id('d2') };
const STUDENT_USERS = [id('e1'), id('e2')];
const ST = [id('f1'), id('f2')];
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const MATH = id('c5');
const SCIENCE = id('c6');

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth = {} as Record<keyof typeof U, string>;
let examId = '';

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U) => ({
  get: (path: string) => http().get(`/v1/schools/${SCHOOL}${path}`).set('Authorization', auth[who]),
  post: (path: string, body: object) =>
    http().post(`/v1/schools/${SCHOOL}${path}`).set('Authorization', auth[who]).send(body),
  put: (path: string, body: object) =>
    http().put(`/v1/schools/${SCHOOL}${path}`).set('Authorization', auth[who]).send(body),
});
const sheet = (sectionId = S8A, subjectId = MATH) =>
  `/marks/sheet?examId=${examId}&sectionId=${sectionId}&subjectId=${subjectId}`;
const body = (submit: boolean, values: (number | 'A' | null)[]) => ({
  examId,
  sectionId: S8A,
  subjectId: MATH,
  submit,
  entries: values.map((v, i) => ({
    studentId: ST[i],
    marks: typeof v === 'number' ? v : null,
    absent: v === 'A',
  })),
});

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (user: string, role: string) =>
    `(gen_random_uuid(), '${SCHOOL}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL}', 'School A', 'sch9801', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.admin}', 'Kavita', now()), ('${U.t1}', 'Rahul', now()), ('${U.t2}', 'Sneha', now()),
      ('${U.principal}', 'Sunita', now()),
      ${STUDENT_USERS.map((u, i) => `('${u}', 'Student ${i + 1}', now())`).join(', ')};
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(U.admin, 'school_admin')}, ${member(U.t1, 'teacher')}, ${member(U.t2, 'teacher')},
      ${member(U.principal, 'principal')},
      ${STUDENT_USERS.map((u) => member(u, 'student')).join(', ')};
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL}', '${YEAR}', '${CLASS_8}', 'B', now());
    INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
      ('${MATH}', '${SCHOOL}', 'Mathematics', 'MATH', now()),
      ('${SCIENCE}', '${SCHOOL}', 'Science', 'SCI', now());
    INSERT INTO staff (id, school_id, user_id, full_name, staff_type, updated_at) VALUES
      ('${STAFF.t1}', '${SCHOOL}', '${U.t1}', 'Rahul', 'teaching', now()),
      ('${STAFF.t2}', '${SCHOOL}', '${U.t2}', 'Sneha', 'teaching', now());
    INSERT INTO timetable_slots (id, school_id, section_id, day, period_no, staff_id, subject_id, updated_at)
      VALUES (gen_random_uuid(), '${SCHOOL}', '${S8A}', 0, 1, '${STAFF.t1}', '${MATH}', now());
    INSERT INTO students (id, school_id, user_id, full_name, admission_number, status, updated_at) VALUES
      ${ST.map((s, i) => `('${s}', '${SCHOOL}', '${STUDENT_USERS[i]}', 'Student ${i + 1}', 'ADM-${i + 1}', 'active', now())`).join(', ')};
    INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
        roll_number, started_on, updated_at) VALUES
      ${ST.map((s, i) => `(gen_random_uuid(), '${SCHOOL}', '${s}', '${YEAR}', '${S8A}', ${i + 1}, '2026-04-01', now())`).join(', ')};
  `);
  prisma = appPrisma(6);
  app = await createTestApp(prisma);
  for (const k of Object.keys(U) as (keyof typeof U)[]) {
    auth[k] = await bearer(app, U[k]);
  }
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('exams', () => {
  it('managers create them; names are unique and passing marks fit', async () => {
    const dto = { name: 'Unit Test 1', maxMarks: 50, passMarks: 17 };
    await as('t1').post('/exams', dto).expect(403);
    await as('admin')
      .post('/exams', { ...dto, passMarks: 51 })
      .expect(400);
    examId = (await as('admin').post('/exams', dto).expect(201)).body.id;
    await as('admin').post('/exams', dto).expect(409);
    const list = await as('t1').get('/exams').expect(200);
    expect(list.body.items).toHaveLength(1);
  });
});

describe('marks', () => {
  it('a teacher sees and enters only what the timetable gives them', async () => {
    const mine = await as('t1').get('/marks/mine').expect(200);
    expect(mine.body.items).toEqual([
      { sectionId: S8A, subjectId: MATH, sectionLabel: '8-A', subjectName: 'Mathematics' },
    ]);
    expect((await as('t2').get('/marks/mine').expect(200)).body.items).toEqual([]);
    await as('t1').get(sheet()).expect(200);
    await as('t1').get(sheet(S8A, SCIENCE)).expect(403);
    await as('t1').get(sheet(S8B)).expect(403);
    await as('t2').get(sheet()).expect(403);
    await as('t2')
      .put('/marks/sheet', body(false, [10, 12]))
      .expect(403);
    await as('t1').get(`/marks/sheets?examId=${examId}`).expect(403);
    // The Admin reads any sheet but does not enter marks.
    expect((await as('admin').get(sheet()).expect(200)).body.canEdit).toBe(false);
    await as('admin')
      .put('/marks/sheet', body(false, [10, 12]))
      .expect(403);
  });

  it('drafts may be partial; submitting needs everyone and is final', async () => {
    const over = await as('t1')
      .put('/marks/sheet', body(false, [51, null]))
      .expect(400);
    expect(over.body.error.code).toBe('marks_over_max');
    const draft = await as('t1')
      .put('/marks/sheet', body(false, [40, null]))
      .expect(200);
    expect(draft.body).toMatchObject({ status: 'draft', canEdit: true });
    // A draft is the teacher's: the Admin's correction route takes submitted sheets only.
    const early = await as('admin')
      .put('/marks/sheet/correction', body(false, [41, null]))
      .expect(409);
    expect(early.body.error.code).toBe('not_submitted');
    const earlyP = await as('principal')
      .put('/marks/sheet/correction', body(false, [41, null]))
      .expect(409);
    expect(earlyP.body.error.code).toBe('not_submitted');
    const partial = await as('t1')
      .put('/marks/sheet', body(true, [40, null]))
      .expect(400);
    expect(partial.body.error.code).toBe('incomplete');
    const done = await as('t1')
      .put('/marks/sheet', body(true, [40, 'A']))
      .expect(200);
    expect(done.body).toMatchObject({ status: 'submitted', canEdit: false });
    const again = await as('t1')
      .put('/marks/sheet', body(false, [45, 'A']))
      .expect(409);
    expect(again.body.error.code).toBe('already_submitted');
  });

  it('the Admin corrects a submitted sheet on its own route, and the change is audited', async () => {
    // Guards: entering needs marks.enter (not the Admin), correcting needs marks.correct (not a teacher).
    await as('admin')
      .put('/marks/sheet', body(false, [42, 'A']))
      .expect(403);
    await as('t1')
      .put('/marks/sheet/correction', body(false, [42, 'A']))
      .expect(403);
    const fixed = await as('admin')
      .put('/marks/sheet/correction', body(false, [42, 'A']))
      .expect(200);
    expect(fixed.body.status).toBe('submitted');
    expect(fixed.body.students[0].marks).toBe(42);
    const all = await as('admin').get(`/marks/sheets?examId=${examId}`).expect(200);
    expect(all.body.items).toMatchObject([{ sectionLabel: '8-A', status: 'submitted' }]);
    const log = await owner.query(
      `SELECT old_value, new_value FROM audit_logs WHERE school_id = $1 AND action = 'marks.corrected'`,
      [SCHOOL],
    );
    expect(log.rows).toEqual([{ old_value: { [ST[0]!]: 40 }, new_value: { [ST[0]!]: 42 } }]);
  });

  it('the Principal also corrects a submitted sheet (marks.correct), audited', async () => {
    await as('principal')
      .put('/marks/sheet', body(false, [43, 'A']))
      .expect(403);
    const fixed = await as('principal')
      .put('/marks/sheet/correction', body(false, [43, 'A']))
      .expect(200);
    expect(fixed.body.students[0].marks).toBe(43);
    const log = await owner.query(
      `SELECT actor_user_id, old_value, new_value FROM audit_logs
        WHERE school_id = $1 AND action = 'marks.corrected' ORDER BY created_at DESC LIMIT 1`,
      [SCHOOL],
    );
    expect(log.rows[0]).toEqual({
      actor_user_id: U.principal,
      old_value: { [ST[0]!]: 42 },
      new_value: { [ST[0]!]: 43 },
    });
  });
});
