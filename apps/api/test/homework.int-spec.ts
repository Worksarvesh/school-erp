/**
 * Assignments over HTTP (docs/api/6a-homework.md):
 * - a teacher gives work only to a class and subject the timetable gives them
 * - only its author records Done and (optional) marks
 * - a student reads only their own section's work and their own record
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
const U = { admin: id('a2'), t1: id('a3'), t2: id('a4'), s1: id('e1') };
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
let homeworkId = '';

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U) => ({
  get: (path: string) => http().get(`/v1/schools/${SCHOOL}${path}`).set('Authorization', auth[who]),
  post: (path: string, body: object) =>
    http().post(`/v1/schools/${SCHOOL}${path}`).set('Authorization', auth[who]).send(body),
  put: (path: string, body: object) =>
    http().put(`/v1/schools/${SCHOOL}${path}`).set('Authorization', auth[who]).send(body),
});
beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (user: string, role: string) =>
    `(gen_random_uuid(), '${SCHOOL}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL}', 'School A', 'sch9802', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.admin}', 'Kavita', now()), ('${U.t1}', 'Rahul', now()), ('${U.t2}', 'Sneha', now()),
      ${STUDENT_USERS.map((u, i) => `('${u}', 'Student ${i + 1}', now())`).join(', ')};
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(U.admin, 'school_admin')}, ${member(U.t1, 'teacher')}, ${member(U.t2, 'teacher')},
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

describe('assignments', () => {
  const work = () => ({
    sectionId: S8A,
    subjectId: MATH,
    title: 'Exercise 7',
    dueDate: todayInIndia(),
    maxMarks: 10,
  });

  it('only for the classes and subjects of the timetable', async () => {
    const targets = await as('t1').get('/homework/targets').expect(200);
    expect(targets.body.items).toMatchObject([
      { sectionId: S8A, subjectId: MATH, sectionName: 'A', students: 2 },
    ]);
    await as('t2').post('/homework', work()).expect(403);
    await as('admin').post('/homework', work()).expect(403);
    await as('t1')
      .post('/homework', { ...work(), subjectId: SCIENCE })
      .expect(403);
    await as('t1')
      .post('/homework', { ...work(), dueDate: '2020-01-01' })
      .expect(400);
    homeworkId = (await as('t1').post('/homework', work()).expect(201)).body.id;
  });

  it('the author records who did it; others cannot', async () => {
    const records = (marks: number) => ({
      records: [{ studentId: ST[0], done: true, marks }],
    });
    await as('t1').put(`/homework/${homeworkId}/records`, records(11)).expect(400);
    await as('t2').put(`/homework/${homeworkId}/records`, records(8)).expect(404);
    await as('t2').get(`/homework/${homeworkId}`).expect(404);
    await as('t1').put(`/homework/${homeworkId}/records`, records(8)).expect(200);
    const list = await as('admin').get('/homework').expect(200);
    expect(list.body.items).toMatchObject([{ sectionLabel: '8-A', done: 1, students: 2 }]);
    expect((await as('admin').get(`/homework/${homeworkId}`).expect(200)).body.canRecord).toBe(
      false,
    );
    expect((await as('t2').get('/homework').expect(200)).body.items).toEqual([]);
  });

  it('a student sees their own work, record and notification', async () => {
    const mine = await as('s1').get('/homework/mine').expect(200);
    expect(mine.body.items).toMatchObject([
      { title: 'Exercise 7', subjectName: 'Mathematics', done: true, marks: 8, maxMarks: 10 },
    ]);
    await as('s1').get('/homework').expect(403);
    await as('s1').get(`/homework/${homeworkId}`).expect(403);
    const bell = await as('s1').get('/notifications').expect(200);
    expect(bell.body.items[0].kind).toBe('homework.assigned');
  });
});
