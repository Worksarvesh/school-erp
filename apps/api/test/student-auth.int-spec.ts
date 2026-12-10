/**
 * Student App sign-in (docs/api/student-auth.md):
 * - a student signs in with the school username and must replace the temporary password first
 * - GET /v1/me/student and my-syllabi show the student only their own data, never across schools
 * - guardian name, mobile and relation are contact fields on the student record: saving them
 *   creates no account, link or membership (parent login is out of V1)
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f1a0-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const PRINCIPAL = id('a1'); // principal of A and B
const ADMIN_A = id('a2');
const ids = (school: string) => ({
  year: id(`${school}01`),
  cls: id(`${school}02`),
  medium: id(`${school}03`),
  section: id(`${school}04`),
  subject: id(`${school}05`),
  syllabus: id(`${school}06`),
});

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth: Record<string, string> = {};

const http = () => request(app.getHttpServer());
const school = (schoolId: string, token: string) => ({
  get: (path: string) =>
    http().get(`/v1/schools/${schoolId}${path}`).set('Authorization', `Bearer ${token}`),
  post: (path: string, body: object) =>
    http()
      .post(`/v1/schools/${schoolId}${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body),
  patch: (path: string, body: object) =>
    http()
      .patch(`/v1/schools/${schoolId}${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body),
});
const me = (path: string, token: string) =>
  http().get(`/v1/me${path}`).set('Authorization', `Bearer ${token}`);

async function admit(schoolId: string, body: Record<string, unknown>) {
  const res = await school(schoolId, auth.principal!)
    .post('/students', { sectionId: ids(schoolId === SCHOOL_A ? 'a' : 'b').section, ...body })
    .expect(201);
  return res.body as {
    student: { id: string };
    credentials: { username: string; temporaryPassword: string };
  };
}

/** First sign-in of an admitted student: temporary password, then their own. */
async function studentToken(credentials: { username: string; temporaryPassword: string }) {
  const login = await http()
    .post('/v1/auth/login')
    .send({ identifier: credentials.username, password: credentials.temporaryPassword })
    .expect(200);
  const token = login.body.accessToken as string;
  await http()
    .post('/v1/me/password')
    .set('Authorization', `Bearer ${token}`)
    .send({ currentPassword: credentials.temporaryPassword, newPassword: 'student-own-pass-1' })
    .expect(204);
  return token;
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`
    INSERT INTO schools (id, name, code, contact_phone, contact_email, updated_at) VALUES
      ('${SCHOOL_A}', 'Vidya Prabodhini', 'sch9401', '+912024440000', 'office@vp.example', now()),
      ('${SCHOOL_B}', 'Jnana Deep', 'sch9402', NULL, NULL, now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${PRINCIPAL}', 'Principal', now()), ('${ADMIN_A}', 'Admin A', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${PRINCIPAL}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_B}', '${PRINCIPAL}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${ADMIN_A}', 'school_admin', 'active', now());
  `);
  for (const [schoolId, k] of [
    [SCHOOL_A, 'a'],
    [SCHOOL_B, 'b'],
  ] as const) {
    const x = ids(k);
    await owner.query(`
      INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
        ('${x.year}', '${schoolId}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
      INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
        ('${x.cls}', '${schoolId}', 'Class 8', 8, now());
      INSERT INTO school_mediums (id, school_id, language_code, semi_english, updated_at) VALUES
        ('${x.medium}', '${schoolId}', 'marathi', true, now());
      INSERT INTO sections (id, school_id, academic_year_id, class_id, name, school_medium_id,
          updated_at) VALUES
        ('${x.section}', '${schoolId}', '${x.year}', '${x.cls}', '${k.toUpperCase()}', '${x.medium}', now());
      INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
        ('${x.subject}', '${schoolId}', 'Mathematics ${k}', 'MATH', now());
      INSERT INTO class_subjects (id, school_id, class_id, subject_id) VALUES
        (gen_random_uuid(), '${schoolId}', '${x.cls}', '${x.subject}');
      INSERT INTO syllabi (id, school_id, academic_year_id, class_id, subject_id, school_medium_id,
          status, published_at, updated_at) VALUES
        ('${x.syllabus}', '${schoolId}', '${x.year}', '${x.cls}', '${x.subject}', '${x.medium}',
         'published', now(), now());
      INSERT INTO syllabus_chapters (id, school_id, syllabus_id, sort_order, title, updated_at) VALUES
        (gen_random_uuid(), '${schoolId}', '${x.syllabus}', 1, 'Rational numbers ${k}', now());
    `);
  }
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
  auth.principal = (await bearer(app, PRINCIPAL)).replace('Bearer ', '');
  auth.admin = (await bearer(app, ADMIN_A)).replace('Bearer ', '');
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('student sign-in', () => {
  it('username + temporary password, forced change, then the own profile', async () => {
    const { student, credentials } = await admit(SCHOOL_A, {
      fullName: 'Aarav Kulkarni',
      admissionNumber: 'S1-1',
    });
    const login = await http()
      .post('/v1/auth/login')
      .send({
        identifier: credentials.username.toLowerCase(),
        password: credentials.temporaryPassword,
      })
      .expect(200);
    expect(login.body.mustChangePassword).toBe(true);
    const token = login.body.accessToken as string;
    const blocked = await me('/student', token).expect(403);
    expect(blocked.body.error.code).toBe('password_change_required');

    await http()
      .post('/v1/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: credentials.temporaryPassword, newPassword: 'aarav-own-pass-1' })
      .expect(204);
    const profile = await me('/student', token).expect(200);
    expect(profile.body.student).toMatchObject({
      id: student.id,
      fullName: 'Aarav Kulkarni',
      username: credentials.username,
      enrollment: { className: 'Class 8', sectionName: 'A', academicYearName: '2026-27' },
      school: { id: SCHOOL_A, name: 'Vidya Prabodhini', contactPhone: '+912024440000' },
    });
    expect(profile.body.student).not.toHaveProperty('userId');

    const syllabi = await school(SCHOOL_A, token).get('/my-syllabi').expect(200);
    expect(syllabi.body.items[0].chapters[0].title).toBe('Rational numbers a');
  });

  it('a student reads only their own data: no other school, no staff routes', async () => {
    const { student, credentials } = await admit(SCHOOL_A, {
      fullName: 'Meera',
      admissionNumber: 'S1-2',
    });
    const token = await studentToken(credentials);
    await school(SCHOOL_B, token).get('/my-syllabi').expect(404);
    await school(SCHOOL_A, token).get('/students').expect(403);
    await school(SCHOOL_A, token).get(`/students/${student.id}`).expect(403);
    // Staff have no own syllabi to read, and no student profile.
    await school(SCHOOL_A, auth.principal!).get('/my-syllabi').expect(403);
    await me('/student', auth.principal!).expect(404);
  });

  it('parent sign-in is not offered in V1', async () => {
    await http().post('/v1/auth/parent/otp/request').send({ phone: '9876500001' }).expect(404);
    await me('/parent', auth.principal!).expect(404);
  });
});

describe('guardian = contact fields on the student record', () => {
  const accountsFor = (phone: string) =>
    owner.query<{ n: string }>(
      `SELECT (SELECT count(*) FROM users WHERE phone = $1)
            + (SELECT count(*) FROM school_memberships WHERE role = 'parent') AS n`,
      [phone],
    );

  it('saved on admission (direct and through an approval) and on edit; no account is made', async () => {
    const direct = await admit(SCHOOL_A, {
      fullName: 'Direct child',
      admissionNumber: 'S1-3',
      guardianName: 'Suresh Patil',
      guardianPhone: '9876500003',
      guardianRelation: 'father',
    });
    const got = await school(SCHOOL_A, auth.principal!)
      .get(`/students/${direct.student.id}`)
      .expect(200);
    expect(got.body).toMatchObject({
      guardianName: 'Suresh Patil',
      guardianPhone: '+919876500003',
      guardianRelation: 'father',
    });

    // The staff app's Add Student: a student_admission request, applied on approval.
    const req = await school(SCHOOL_A, auth.admin!)
      .post('/approvals', {
        type: 'student_admission',
        title: 'Student admission',
        payload: {
          fullName: 'Approved child',
          admissionNumber: 'S1-4',
          sectionId: ids('a').section,
          rollNumber: 4,
          guardianName: 'Lata Joshi',
          guardianPhone: '9876500004',
          guardianRelation: 'mother',
        },
      })
      .expect(201);
    await school(SCHOOL_A, auth.principal!)
      .post(`/approvals/${req.body.request.id}/approve`, {})
      .expect(200);
    const list = await school(SCHOOL_A, auth.principal!).get('/students?q=Approved').expect(200);
    const approvedId = (list.body.items as { id: string; fullName: string }[]).find(
      (s) => s.fullName === 'Approved child',
    )!.id;
    const approved = await school(SCHOOL_A, auth.principal!)
      .get(`/students/${approvedId}`)
      .expect(200);
    expect(approved.body).toMatchObject({
      guardianName: 'Lata Joshi',
      guardianPhone: '+919876500004',
      guardianRelation: 'mother',
    });

    // Edit Student: name, mobile and relation change on the record.
    const edited = await school(SCHOOL_A, auth.principal!)
      .patch(`/students/${direct.student.id}`, {
        guardianName: 'Asha Patil',
        guardianPhone: '9876500005',
        guardianRelation: 'mother',
      })
      .expect(200);
    expect(edited.body).toMatchObject({
      guardianName: 'Asha Patil',
      guardianPhone: '+919876500005',
      guardianRelation: 'mother',
    });

    for (const phone of ['+919876500003', '+919876500004', '+919876500005']) {
      expect(Number((await accountsFor(phone)).rows[0]!.n)).toBe(0);
    }

    // The student sees the contact on their own profile.
    const token = await studentToken(direct.credentials);
    const profile = await me('/student', token).expect(200);
    expect(profile.body.student).toMatchObject({
      guardianName: 'Asha Patil',
      guardianPhone: '+919876500005',
      guardianRelation: 'mother',
    });
  });

  it('refuses an unknown relation', async () => {
    await school(SCHOOL_A, auth.principal!)
      .post('/students', {
        fullName: 'X',
        admissionNumber: 'S1-6',
        guardianRelation: 'uncle',
      })
      .expect(400);
  });
});
