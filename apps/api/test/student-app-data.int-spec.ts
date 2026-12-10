/**
 * Student App data over HTTP (docs/api/student-app-data.md): staff publish notices, mark
 * attendance, give assignments, enter and publish marks and keep the timetable; each student sees
 * exactly their own (own section, own marks, published exams only), never another section's or
 * another school's.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { todayInIndia } from '../src/common/dates.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c9-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  admin: id('a2'),
  t1: id('a3'),
  t2: id('a4'),
  s1: id('e1'),
  s2: id('e2'),
  principalB: id('b1'),
  sB: id('b2'),
};
const STAFF = { t1: id('d1'), t2: id('d2') };
const ST = { s1: id('f1'), s2: id('f2'), sB: id('f3') };
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const MATH = id('c5');
const SCIENCE = id('c6');
const YEAR_B = id('b3');
const CLASS_B = id('b4');
const SECTION_B = id('b5');
const TODAY = todayInIndia();

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth = {} as Record<keyof typeof U, string>;

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U, school = SCHOOL) => ({
  get: (path: string) => http().get(`/v1/schools/${school}${path}`).set('Authorization', auth[who]),
  post: (path: string, body: object = {}) =>
    http().post(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
  put: (path: string, body: object) =>
    http().put(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
});
const titles = (res: request.Response) =>
  (res.body.items as { title: string }[]).map((n) => n.title).sort();

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL}', 'School A', 'sch9811', now()), ('${SCHOOL_B}', 'School B', 'sch9812', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ${Object.entries(U)
        .map(([k, u]) => `('${u}', '${k}', now())`)
        .join(', ')};
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL, U.principal, 'principal')}, ${member(SCHOOL, U.admin, 'school_admin')},
      ${member(SCHOOL, U.t1, 'teacher')}, ${member(SCHOOL, U.t2, 'teacher')},
      ${member(SCHOOL, U.s1, 'student')}, ${member(SCHOOL, U.s2, 'student')},
      ${member(SCHOOL_B, U.principalB, 'principal')}, ${member(SCHOOL_B, U.sB, 'student')};
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL}', '2026-27', '2026-04-01', '2027-03-31', 'active', now()),
      ('${YEAR_B}', '${SCHOOL_B}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL}', 'Class 8', 8, now()), ('${CLASS_B}', '${SCHOOL_B}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL}', '${YEAR}', '${CLASS_8}', 'B', now()),
      ('${SECTION_B}', '${SCHOOL_B}', '${YEAR_B}', '${CLASS_B}', 'A', now());
    INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
      ('${MATH}', '${SCHOOL}', 'Mathematics', 'MATH', now()),
      ('${SCIENCE}', '${SCHOOL}', 'Science', 'SCI', now());
    INSERT INTO staff (id, school_id, user_id, full_name, staff_type, class_teacher_section_id, updated_at)
      VALUES ('${STAFF.t1}', '${SCHOOL}', '${U.t1}', 'Rahul', 'teaching', '${S8A}', now()),
             ('${STAFF.t2}', '${SCHOOL}', '${U.t2}', 'Sneha', 'teaching', '${S8B}', now());
    INSERT INTO teacher_assignments (id, school_id, academic_year_id, staff_id, section_id, subject_id,
        type, valid_from) VALUES
      (gen_random_uuid(), '${SCHOOL}', '${YEAR}', '${STAFF.t1}', '${S8A}', NULL, 'class_teacher', '2026-04-01'),
      (gen_random_uuid(), '${SCHOOL}', '${YEAR}', '${STAFF.t2}', '${S8B}', NULL, 'class_teacher', '2026-04-01');
    INSERT INTO timetable_slots (id, school_id, section_id, day, period_no, staff_id, subject_id, updated_at)
      VALUES (gen_random_uuid(), '${SCHOOL}', '${S8A}', 0, 1, '${STAFF.t1}', '${MATH}', now()),
             (gen_random_uuid(), '${SCHOOL}', '${S8B}', 1, 2, '${STAFF.t2}', '${SCIENCE}', now());
    INSERT INTO students (id, school_id, user_id, full_name, admission_number, status, updated_at) VALUES
      ('${ST.s1}', '${SCHOOL}', '${U.s1}', 'Asha', 'ADM-1', 'active', now()),
      ('${ST.s2}', '${SCHOOL}', '${U.s2}', 'Bharat', 'ADM-2', 'active', now()),
      ('${ST.sB}', '${SCHOOL_B}', '${U.sB}', 'Chitra', 'ADM-1', 'active', now());
    INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
        roll_number, started_on, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL}', '${ST.s1}', '${YEAR}', '${S8A}', 1, '2026-04-01', now()),
      (gen_random_uuid(), '${SCHOOL}', '${ST.s2}', '${YEAR}', '${S8B}', 1, '2026-04-01', now()),
      (gen_random_uuid(), '${SCHOOL_B}', '${ST.sB}', '${YEAR_B}', '${SECTION_B}', 1, '2026-04-01', now());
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

describe('notices', () => {
  it('a student reads whole-school, student and own-section notices only', async () => {
    const post = (title: string, audience: string, sectionIds?: string[]) =>
      as('principal')
        .post('/notices', { title, audience, ...(sectionIds && { sectionIds }) })
        .expect(201);
    await post('All', 'all');
    await post('Students', 'students');
    await post('Staff', 'staff');
    await post('Only 8A', 'sections', [S8A]);
    await post('Only 8B', 'sections', [S8B]);
    await as('principalB', SCHOOL_B).post('/notices', { title: 'School B', audience: 'all' });

    expect(titles(await as('s1').get('/notices').expect(200))).toEqual([
      'All',
      'Only 8A',
      'Students',
    ]);
    expect(titles(await as('s2').get('/notices').expect(200))).toEqual([
      'All',
      'Only 8B',
      'Students',
    ]);
    expect(titles(await as('sB', SCHOOL_B).get('/notices').expect(200))).toEqual(['School B']);
    await as('s1', SCHOOL_B).get('/notices').expect(404);
  });
});

describe('attendance', () => {
  it('a student sees only their own days and percentage', async () => {
    await as('t1')
      .put('/attendance/daily', {
        sectionId: S8A,
        date: TODAY,
        marks: [{ studentId: ST.s1, status: 'absent' }],
      })
      .expect(200);
    await as('t2')
      .put('/attendance/daily', {
        sectionId: S8B,
        date: TODAY,
        marks: [{ studentId: ST.s2, status: 'present' }],
      })
      .expect(200);

    const s1 = (await as('s1').get('/attendance/my').expect(200)).body;
    expect(s1).toMatchObject({ enrolled: true, days: [{ date: TODAY, status: 'absent' }] });
    expect(s1.overall).toEqual({ present: 0, absent: 1, percent: 0 });
    expect(s1.months.find((m: { month: string }) => m.month === TODAY.slice(0, 7))).toMatchObject({
      present: 0,
      absent: 1,
    });
    const s2 = (await as('s2').get('/attendance/my').expect(200)).body;
    expect(s2.days).toEqual([{ date: TODAY, status: 'present' }]);
    expect(s2.overall.percent).toBe(100);

    // School B's student has no marks there; staff routes stay closed to students.
    expect((await as('sB', SCHOOL_B).get('/attendance/my').expect(200)).body.days).toEqual([]);
    await as('s1', SCHOOL_B).get('/attendance/my').expect(404);
    await as('s1')
      .get(`/attendance/month?sectionId=${S8A}&month=${TODAY.slice(0, 7)}`)
      .expect(403);
    await as('s1').get(`/attendance/students/${ST.s2}?sectionId=${S8B}`).expect(403);
    await as('t1').get('/attendance/my').expect(403);
  });
});

describe('homework', () => {
  let own = '';
  let other = '';

  it('a student lists only their section and marks their own done', async () => {
    const give = (who: 't1' | 't2', sectionId: string, subjectId: string, title: string) =>
      as(who)
        .post('/homework', { sectionId, subjectId, title, dueDate: TODAY })
        .expect(201)
        .then((r) => r.body.id as string);
    own = await give('t1', S8A, MATH, 'Exercise 7');
    other = await give('t2', S8B, SCIENCE, 'Lab notes');

    const mine = await as('s1').get('/homework/mine').expect(200);
    expect(mine.body.items).toMatchObject([
      { id: own, title: 'Exercise 7', done: false, markedDoneOn: null },
    ]);
    expect(mine.body.items).toHaveLength(1);

    await as('s1').post(`/homework/${other}/done`).expect(404);
    await as('s1').post(`/homework/${own}/done`).expect(200);
    await as('s1').post(`/homework/${own}/done`).expect(200);
    const after = await as('s1').get('/homework/mine').expect(200);
    // The student's own "done" never sets the teacher's tick.
    expect(after.body.items).toMatchObject([{ id: own, done: false, markedDoneOn: TODAY }]);
    expect((await as('s2').get('/homework/mine').expect(200)).body.items).toMatchObject([
      { id: other, markedDoneOn: null },
    ]);
    await as('t1').post(`/homework/${own}/done`).expect(403);
    await as('sB', SCHOOL_B).post(`/homework/${own}/done`).expect(404);
  });
});

describe('timetable', () => {
  it("a student sees only their own section's periods", async () => {
    const s1 = (await as('s1').get('/timetable/mine').expect(200)).body;
    expect(s1.sectionId).toBe(S8A);
    expect(s1.slots).toEqual([
      {
        day: 0,
        periodNo: 1,
        from: '08:00',
        to: '08:45',
        subjectName: 'Mathematics',
        teacherName: 'Rahul',
      },
    ]);
    const s2 = (await as('s2').get('/timetable/mine').expect(200)).body;
    expect(s2.slots).toMatchObject([{ day: 1, periodNo: 2, subjectName: 'Science' }]);
    expect((await as('sB', SCHOOL_B).get('/timetable/mine').expect(200)).body.slots).toEqual([]);
    await as('s1').get('/timetable').expect(403);
  });
});

describe('results', () => {
  let term = '';
  let unit = '';
  const submit = (
    who: 't1' | 't2',
    examId: string,
    sectionId: string,
    subjectId: string,
    marks: number,
    studentId: string,
  ) =>
    as(who)
      .put('/marks/sheet', {
        examId,
        sectionId,
        subjectId,
        submit: true,
        entries: [{ studentId, marks, absent: false }],
      })
      .expect(200);

  it('unpublished results stay hidden; published ones show the student only their marks', async () => {
    const exam = (name: string) =>
      as('admin')
        .post('/exams', { name, maxMarks: 50, passMarks: 17 })
        .expect(201)
        .then((r) => r.body.id as string);
    term = await exam('Mid Term');
    unit = await exam('Unit Test 1');
    await submit('t1', term, S8A, MATH, 41, ST.s1);
    await submit('t2', term, S8B, SCIENCE, 33, ST.s2);
    await submit('t1', unit, S8A, MATH, 20, ST.s1);

    expect((await as('s1').get('/exams/my-results').expect(200)).body.items).toEqual([]);

    await as('t1').post(`/exams/${term}/publish-results`).expect(403);
    await as('s1').post(`/exams/${term}/publish-results`).expect(403);
    await as('principalB', SCHOOL_B).post(`/exams/${term}/publish-results`).expect(404);
    const published = await as('principal').post(`/exams/${term}/publish-results`).expect(200);
    expect(published.body.resultsPublishedAt).toEqual(expect.any(String));
    await as('principal').post(`/exams/${term}/publish-results`).expect(200); // once only
    // The Admin cannot publish directly: it asks through a results_publication approval.
    await as('admin').post(`/exams/${term}/publish-results`).expect(403);

    const s1 = (await as('s1').get('/exams/my-results').expect(200)).body.items;
    expect(s1).toEqual([
      {
        id: term,
        name: 'Mid Term',
        maxMarks: 50,
        passMarks: 17,
        publishedAt: expect.any(String),
        subjects: [{ subjectName: 'Mathematics', marks: 41, absent: false }],
      },
    ]);
    const s2 = (await as('s2').get('/exams/my-results').expect(200)).body.items;
    expect(s2).toMatchObject([{ id: term, subjects: [{ subjectName: 'Science', marks: 33 }] }]);
    expect((await as('sB', SCHOOL_B).get('/exams/my-results').expect(200)).body.items).toEqual([]);
    await as('s1', SCHOOL_B).get('/exams/my-results').expect(404);
    await as('s1')
      .get(`/marks/sheet?examId=${term}&sectionId=${S8A}&subjectId=${MATH}`)
      .expect(403);
    const audits = await owner.query(
      `SELECT count(*)::int AS n FROM audit_logs WHERE action = 'exam.results_published'`,
    );
    expect(audits.rows[0].n).toBe(1);
  });

  it('the Admin asks to publish; results reach students only after the Principal approves', async () => {
    const ask = (examId: string) =>
      as('admin')
        .post('/approvals', {
          type: 'results_publication',
          title: 'Unit Test 1 results',
          payload: { examId },
        })
        .expect(201)
        .then((r) => r.body.request.id as string);
    const names = async () =>
      ((await as('s1').get('/exams/my-results').expect(200)).body.items as { name: string }[]).map(
        (e) => e.name,
      );

    const rejected = await ask(unit);
    await as('principal').post(`/approvals/${rejected}/reject`, { reason: 'Not yet' }).expect(200);
    expect(await names()).toEqual(['Mid Term']);

    const req = await ask(unit);
    expect(await names()).toEqual(['Mid Term']); // pending: still hidden
    await as('admin').post(`/approvals/${req}/approve`).expect(403);
    await as('principal').post(`/approvals/${req}/approve`).expect(200);
    expect((await names()).sort()).toEqual(['Mid Term', 'Unit Test 1']);
    const unitRow = (await as('s1').get('/exams/my-results').expect(200)).body.items.find(
      (e: { id: string }) => e.id === unit,
    );
    expect(unitRow.subjects).toEqual([{ subjectName: 'Mathematics', marks: 20, absent: false }]);
    // A request must name an exam.
    await as('admin')
      .post('/approvals', {
        type: 'results_publication',
        title: 'x',
        payload: { examId: 'not-a-uuid' },
      })
      .expect(400);
  });
});
