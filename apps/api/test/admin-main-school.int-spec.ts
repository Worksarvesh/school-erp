/**
 * Admins work in the Principal's school (decided by the user 2026-12-09, docs/decisions.md
 * "Admins work in the Principal's school"), end to end over HTTP:
 * - the Principal adds an Admin: membership and staff record in the main school, username from
 *   its code; the Admin signs in to that school
 * - GET /setup-status: no setup wizard for a school with a year and classes, the wizard for an
 *   empty one, whoever asks
 * - the Admin's class, section, subject and syllabus-publish requests reach the Principal's and
 *   the Vice Principal's inbox, apply on approval (seen by the Admin and a teacher), and a
 *   rejected one applies nothing; an academic year is the Principal's alone
 * - teaching and non-teaching staff from the Admin are created on approval, in the main school
 * - the Admin lists its own requests with their statuses, never decides them, and an Admin of
 *   another school sees none of it
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c1-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = { principal: id('a1'), vp: id('a2'), principalB: id('b1') };
const NEW_PASSWORD = 'my-own-password-123';

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth: Record<string, string> = {};

const http = () => request(app.getHttpServer());
const as = (who: string, school = SCHOOL_A) => {
  const url = (path: string) => `/v1/schools/${school}${path}`;
  const set = (r: request.Test) => r.set('Authorization', auth[who]!);
  return {
    get: (path: string) => set(http().get(url(path))),
    post: (path: string, body: object = {}) => set(http().post(url(path))).send(body),
    put: (path: string, body: object) => set(http().put(url(path))).send(body),
  };
};
const q = async <T extends object>(sql: string, params: unknown[] = []) =>
  (await owner.query<T & pg.QueryResultRow>(sql, params)).rows;

/** Real sign-in with the temporary password, replaced at once; returns a bearer for the new one. */
async function signInFirstTime(username: string, temporaryPassword: string): Promise<string> {
  const login = (password: string) =>
    http().post('/v1/auth/login').send({ identifier: username, password }).expect(200);
  const first = await login(temporaryPassword);
  expect(first.body.mustChangePassword).toBe(true);
  await http()
    .post('/v1/me/password')
    .set('Authorization', `Bearer ${first.body.accessToken as string}`)
    .send({ currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })
    .expect(204);
  return `Bearer ${(await login(NEW_PASSWORD)).body.accessToken as string}`;
}

async function ask(who: string, type: string, payload: object, school = SCHOOL_A) {
  const res = await as(who, school)
    .post('/approvals', { type, title: `${type} test`, payload })
    .expect(201);
  expect(res.body.applied).toBe(false);
  return res.body.request.id as string;
}
const inboxIds = async (who: string) =>
  (
    (await as(who).get('/approvals/inbox?status=pending').expect(200)).body.items as {
      id: string;
      school: { id: string; workspace: boolean };
    }[]
  ).map((i) => {
    expect(i.school).toMatchObject({ id: SCHOOL_A, workspace: false });
    return i.id;
  });
const names = async (who: string, path: string) =>
  ((await as(who).get(path).expect(200)).body.items as { name: string }[]).map((x) => x.name);

let yearId: string;
let class1: string;
let mathId: string;
let mediumId: string;

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9801', now()),
      ('${SCHOOL_B}', 'School B', 'sch9802', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Principal A', now()),
      ('${U.vp}', 'VP A', now()),
      ('${U.principalB}', 'Principal B', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL_A, U.principal, 'principal')},
      ${member(SCHOOL_A, U.vp, 'vice_principal')},
      ${member(SCHOOL_B, U.principalB, 'principal')};
  `);
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
  for (const [k, userId] of Object.entries(U)) {
    auth[k] = await bearer(app, userId);
  }
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('the Principal sets up school A and adds an Admin', () => {
  it('needs the wizard while empty; not once a year and a class exist', async () => {
    expect((await as('principal').get('/setup-status').expect(200)).body).toEqual({
      pending: true,
      academicYears: 0,
      classes: 0,
    });
    yearId = (
      await as('principal')
        .post('/academic-years', {
          name: '2026-27',
          startsOn: '2026-04-01',
          endsOn: '2027-03-31',
          status: 'active',
        })
        .expect(201)
    ).body.id as string;
    expect((await as('principal').get('/setup-status').expect(200)).body.pending).toBe(true);
    class1 = (await as('principal').post('/classes', { name: 'Class 1', grade: 1 }).expect(201))
      .body.id as string;
    await as('principal')
      .post('/sections', { academicYearId: yearId, classId: class1, name: 'A' })
      .expect(201);
    mathId = (
      await as('principal').post('/subjects', { name: 'Mathematics', code: 'MATH' }).expect(201)
    ).body.id as string;
    await as('principal')
      .put(`/classes/${class1}/subjects`, { subjectIds: [mathId] })
      .expect(200);
    mediumId = (await as('principal').post('/mediums', { languageCode: 'marathi' }).expect(201))
      .body.id as string;
    expect((await as('principal').get('/setup-status').expect(200)).body).toEqual({
      pending: false,
      academicYears: 1,
      classes: 1,
    });
  });

  it("puts the new Admin in the main school with the main school's username", async () => {
    const res = await as('principal')
      .post('/staff', { fullName: 'Kavita Joshi', staffType: 'admin' })
      .expect(201);
    expect(res.body.schoolId).toBe(SCHOOL_A);
    expect(res.body.credentials.username).toBe('SCH9801A0001');
    expect(await q(`SELECT 1 FROM schools WHERE parent_school_id IS NOT NULL`)).toEqual([]);
    const m = await q<{ school_id: string; role: string }>(
      `SELECT m.school_id, m.role FROM school_memberships m JOIN users u ON u.id = m.user_id
       WHERE u.username = 'sch9801a0001'`,
    );
    expect(m).toEqual([{ school_id: SCHOOL_A, role: 'school_admin' }]);

    auth.admin = await signInFirstTime('SCH9801A0001', res.body.credentials.temporaryPassword);
    const me = await http().get('/v1/me').set('Authorization', auth.admin).expect(200);
    expect(me.body.schools.map((s: { schoolId: string }) => s.schoolId)).toEqual([SCHOOL_A]);
    // Joining a set-up school: straight to the dashboard, no wizard.
    expect((await as('admin').get('/setup-status').expect(200)).body.pending).toBe(false);
    await as('admin').get('/staff/me').expect(200);
  });

  it('a teacher of school A signs in (no wizard either); an empty school still gets it', async () => {
    const t = await as('principal')
      .post('/staff', { fullName: 'Teacher One', staffType: 'teaching' })
      .expect(201);
    auth.teacher = await signInFirstTime(
      t.body.credentials.username as string,
      t.body.credentials.temporaryPassword as string,
    );
    expect((await as('teacher').get('/setup-status').expect(200)).body.pending).toBe(false);

    const b = await as('principalB', SCHOOL_B)
      .post('/staff', { fullName: 'Admin B', staffType: 'admin' })
      .expect(201);
    expect(b.body.credentials.username).toBe('SCH9802A0001');
    auth.adminB = await signInFirstTime('SCH9802A0001', b.body.credentials.temporaryPassword);
    expect((await as('adminB', SCHOOL_B).get('/setup-status').expect(200)).body.pending).toBe(true);
  });
});

const R: Record<string, string> = {};

describe("the Admin's setup requests go to the Principal and the Vice Principal", () => {
  it('reach both inboxes and change nothing before a decision', async () => {
    R.cls = await ask('admin', 'setup_change', {
      change: 'classes.bulk',
      academicYearId: yearId,
      classes: [{ name: 'Class 2', grade: 2 }],
      sectionNames: ['A'],
    });
    R.section = await ask('admin', 'setup_change', {
      change: 'section.create',
      academicYearId: yearId,
      classId: class1,
      name: 'B',
    });
    R.subject = await ask('admin', 'setup_change', {
      change: 'subject.create',
      name: 'Science',
      code: 'SCI',
    });
    // Syllabus drafts are the Admin's own; publishing is a request.
    const draft = await as('admin')
      .post('/syllabi', {
        academicYearId: yearId,
        classId: class1,
        subjectId: mathId,
        schoolMediumId: mediumId,
      })
      .expect(201);
    R.syllabusId = draft.body.id as string;
    await as('admin').post(`/syllabi/${R.syllabusId}/chapters`, { title: 'Numbers' }).expect(201);
    await as('admin').post(`/syllabi/${R.syllabusId}/publish`).expect(403);
    R.publish = await ask('admin', 'setup_change', {
      change: 'syllabus.publish',
      syllabusId: R.syllabusId,
    });

    const wanted = [R.cls, R.section, R.subject, R.publish];
    for (const who of ['principal', 'vp']) {
      expect(await inboxIds(who)).toEqual(expect.arrayContaining(wanted));
    }
    expect(await names('admin', '/classes')).toEqual(['Class 1']);
    expect(await names('admin', '/subjects')).toEqual(['Mathematics']);
  });

  it('the Admin cannot decide its own requests and has no inbox', async () => {
    await as('admin').post(`/approvals/${R.cls}/approve`).expect(403);
    await as('admin').post(`/approvals/${R.cls}/reject`, { reason: 'no' }).expect(403);
    await as('admin').get('/approvals/inbox').expect(403);
  });

  it('applies on approval by either leader; the Admin and a teacher see it', async () => {
    await as('vp').post(`/approvals/${R.cls}/approve`).expect(200);
    await as('vp').post(`/approvals/${R.section}/approve`).expect(200);
    await as('principal').post(`/approvals/${R.subject}/approve`).expect(200);
    await as('principal').post(`/approvals/${R.publish}/approve`).expect(200);

    for (const who of ['admin', 'teacher']) {
      expect(await names(who, '/classes')).toEqual(expect.arrayContaining(['Class 1', 'Class 2']));
      expect(await names(who, '/subjects')).toEqual(
        expect.arrayContaining(['Mathematics', 'Science']),
      );
      const sections = await as(who)
        .get(`/sections?academicYearId=${yearId}&classId=${class1}`)
        .expect(200);
      expect(sections.body.items.map((s: { name: string }) => s.name).sort()).toEqual(['A', 'B']);
      expect((await as(who).get(`/syllabi/${R.syllabusId}`).expect(200)).body.status).toBe(
        'published',
      );
    }
  });

  it('a rejected request applies nothing', async () => {
    R.rejected = await ask('admin', 'setup_change', {
      change: 'subject.create',
      name: 'Drawing',
      code: 'DRAW',
    });
    await as('principal')
      .post(`/approvals/${R.rejected}/reject`, { reason: 'Not this year' })
      .expect(200);
    await as('vp').post(`/approvals/${R.rejected}/approve`).expect(409);
    expect(await names('admin', '/subjects')).not.toContain('Drawing');
    expect(await q(`SELECT 1 FROM subjects WHERE code = 'DRAW'`)).toEqual([]);
  });

  it('an academic year is decided by the Principal only', async () => {
    R.year = await ask('admin', 'academic_year', {
      name: '2027-28',
      startsOn: '2027-04-01',
      endsOn: '2028-03-31',
    });
    expect(await inboxIds('vp')).not.toContain(R.year);
    expect(await inboxIds('principal')).toContain(R.year);
    await as('vp').post(`/approvals/${R.year}/approve`).expect(403);
    await as('principal').post(`/approvals/${R.year}/approve`).expect(200);
    expect(await names('admin', '/academic-years')).toContain('2027-28');
  });
});

describe("the Admin's staff additions", () => {
  it('creates teaching and non-teaching staff in the main school on approval', async () => {
    const [d] = await q<{ id: string }>(
      `INSERT INTO staff_designations (id, school_id, name, updated_at)
       VALUES (gen_random_uuid(), $1, 'Peon', now()) RETURNING id`,
      [SCHOOL_A],
    );
    // The login is made when the request is sent; it opens the school on approval.
    const sent = await as('admin')
      .post('/approvals', {
        type: 'teacher_addition',
        title: 'teacher_addition test',
        payload: { fullName: 'Sneha Wankhede', staffType: 'teaching' },
      })
      .expect(201);
    R.teacher = sent.body.request.id as string;
    const cred = sent.body as { credentials: { username: string; temporaryPassword: string } };
    R.nts = await ask('admin', 'non_teaching_staff_addition', {
      fullName: 'Ganesh Kale',
      staffType: 'non_teaching',
      designationId: d!.id,
    });
    const people = `SELECT school_id, staff_type FROM staff
      WHERE full_name IN ('Sneha Wankhede', 'Ganesh Kale') ORDER BY full_name`;
    expect(await q(people)).toEqual([]);
    expect(await inboxIds('principal')).toEqual(expect.arrayContaining([R.teacher, R.nts]));

    await as('vp').post(`/approvals/${R.teacher}/approve`).expect(200);
    await as('principal').post(`/approvals/${R.nts}/approve`).expect(200);
    expect(await q(people)).toEqual([
      { school_id: SCHOOL_A, staff_type: 'non_teaching' },
      { school_id: SCHOOL_A, staff_type: 'teaching' },
    ]);
    expect(cred.credentials.username).toMatch(/^SCH9801TS\d{4}$/);
    const tAuth = await signInFirstTime(
      cred.credentials.username,
      cred.credentials.temporaryPassword,
    );
    await http()
      .get(`/v1/schools/${SCHOOL_A}/setup-status`)
      .set('Authorization', tAuth)
      .expect(200);
  });

  it('the Admin lists its own requests with their statuses', async () => {
    R.pending = await ask('admin', 'holiday', { name: 'Diwali', from: '2027-11-09' });
    const mine = await as('admin').get('/approvals/mine').expect(200);
    const status = Object.fromEntries(
      (mine.body.items as { id: string; status: string }[]).map((i) => [i.id, i.status]),
    );
    expect(status).toEqual({
      [R.cls!]: 'approved',
      [R.section!]: 'approved',
      [R.subject!]: 'approved',
      [R.publish!]: 'approved',
      [R.rejected!]: 'rejected',
      [R.year!]: 'approved',
      [R.teacher!]: 'approved',
      [R.nts!]: 'approved',
      [R.pending!]: 'pending',
    });
    const one = await as('admin').get(`/approvals/${R.rejected}`).expect(200);
    expect(one.body).toMatchObject({ status: 'rejected', rejectReason: 'Not this year' });
  });
});

describe('isolation', () => {
  it("an Admin of another school sees none of school A's requests", async () => {
    await as('adminB').get('/approvals/mine').expect(404);
    await as('adminB').get(`/approvals/${R.pending}`).expect(404);
    await as('adminB').post(`/approvals/${R.pending}/cancel`).expect(404);
    await as('adminB').get('/setup-status').expect(404);
    expect((await as('adminB', SCHOOL_B).get('/approvals/mine').expect(200)).body.items).toEqual(
      [],
    );
    await as('adminB', SCHOOL_B).get(`/approvals/${R.pending}`).expect(404);
    const inboxB = await as('principalB', SCHOOL_B).get('/approvals/inbox').expect(200);
    expect(inboxB.body.items).toEqual([]);
  });
});
