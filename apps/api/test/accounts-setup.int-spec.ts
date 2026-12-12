/**
 * School-issued accounts, school setup, staff and students over HTTP:
 * - usernames SCH<school><code><number> per school and role code, never repeated, even in parallel
 * - 6-character temporary passwords: shown once, must be replaced at first sign-in
 * - Principal-only Admin / Vice Principal accounts; Admin adds teachers, staff and students
 * - a new Admin joins the Principal's school (no Admin workspace since 2026-12-09)
 * - academic years, timings, classes, sections, subjects; students enrolled in sections
 * - password resets; deactivation removes school access; nothing crosses schools
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { TEMPORARY_ALPHABET, TEMPORARY_PASSWORD } from '../src/auth/password.service.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0a9-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const PRINCIPAL_A = id('a1');
const PRINCIPAL_B = id('b1');
const NEW_PASSWORD = 'my-own-password-123';
const TEMP = {
  asymmetricMatch: (p: unknown) =>
    typeof p === 'string' &&
    TEMPORARY_PASSWORD.test(p) &&
    new Set(p).size === 6 &&
    [...p].every((c) => TEMPORARY_ALPHABET.includes(c)),
};

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
let principalA: string;
let principalB: string;

const http = () => request(app.getHttpServer());
const as = (auth: string) => ({
  get: (path: string) => http().get(path).set('Authorization', auth),
  post: (path: string, body: object = {}) =>
    http().post(path).set('Authorization', auth).send(body),
  patch: (path: string, body: object) => http().patch(path).set('Authorization', auth).send(body),
  put: (path: string, body: object) => http().put(path).set('Authorization', auth).send(body),
});
/** The school the Admin works in: the Principal's school (decisions 2026-12-09). */
const HOME = SCHOOL_A;
const a = (path: string) => `/v1/schools/${HOME}${path}`;
const main = (path: string) => `/v1/schools/${SCHOOL_A}${path}`;
const login = (identifier: string, password: string) =>
  http().post('/v1/auth/login').send({ identifier, password });
const tokenOf = async (identifier: string, password: string) =>
  `Bearer ${(await login(identifier, password).expect(200)).body.accessToken as string}`;

/** Signs in with the temporary password, replaces it, returns a token for the new one. */
async function activate(username: string, temporaryPassword: string): Promise<string> {
  const first = await login(username, temporaryPassword).expect(200);
  expect(first.body.mustChangePassword).toBe(true);
  await as(`Bearer ${first.body.accessToken}`)
    .post('/v1/me/password', { currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })
    .expect(204);
  return tokenOf(username, NEW_PASSWORD);
}

let adminAuth: string;
let admin2Auth: string;
let yearId: string;
let sectionA8: string;

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9001', now()),
      ('${SCHOOL_B}', 'School B', 'sch9002', now());
    INSERT INTO users (id, full_name, phone, updated_at) VALUES
      ('${PRINCIPAL_A}', 'Principal A', '+919000000401', now()),
      ('${PRINCIPAL_B}', 'Principal B', '+919000000402', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${PRINCIPAL_A}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_B}', '${PRINCIPAL_B}', 'principal', 'active', now());
    SELECT setval('school_code_seq', 9100, false);
  `);
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
  principalA = await bearer(app, PRINCIPAL_A);
  principalB = await bearer(app, PRINCIPAL_B);
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('Admin and Vice Principal accounts (Principal only)', () => {
  it("adds each new Admin to the Principal's school: SCH9001A0001, then SCH9001A0002", async () => {
    const first = await as(principalA)
      .post(main('/staff'), { fullName: 'Kavita Joshi', staffType: 'admin', mobile: '9876500001' })
      .expect(201);
    expect(first.body.credentials.username).toBe('SCH9001A0001');
    expect(first.body.schoolId).toBe(SCHOOL_A);
    expect(first.body.credentials.temporaryPassword).toEqual(TEMP);
    expect(first.body.staff).toMatchObject({
      fullName: 'Kavita Joshi',
      staffType: 'admin',
      mobile: '+919876500001',
      username: 'SCH9001A0001',
      status: 'active',
    });
    // No Admin workspace: the membership and staff record are in school A.
    const { rows: ws } = await owner.query(
      `SELECT id FROM schools WHERE parent_school_id IS NOT NULL`,
    );
    expect(ws).toEqual([]);
    const { rows: m } = await owner.query<{ school_id: string; role: string }>(
      `SELECT m.school_id, m.role FROM school_memberships m JOIN users u ON u.id = m.user_id
       WHERE u.username = 'sch9001a0001'`,
    );
    expect(m).toEqual([{ school_id: SCHOOL_A, role: 'school_admin' }]);
    // The password is never stored in plain text.
    const { rows } = await owner.query<{ password_hash: string; must_change_password: boolean }>(
      `SELECT c.password_hash, c.must_change_password FROM credentials c
       JOIN users u ON u.id = c.user_id WHERE u.username = 'sch9001a0001'`,
    );
    expect(rows[0]!.password_hash).toMatch(/^\$argon2id\$/);
    expect(rows[0]!.must_change_password).toBe(true);

    adminAuth = await activate('sch9001a0001', first.body.credentials.temporaryPassword);

    const second = await as(principalA)
      .post(main('/staff'), { fullName: 'Second Admin', staffType: 'admin' })
      .expect(201);
    expect(second.body.credentials.username).toBe('SCH9001A0002');
    expect(second.body.schoolId).toBe(SCHOOL_A);
    admin2Auth = await activate('sch9001a0002', second.body.credentials.temporaryPassword);
    // A Vice Principal stays in the school the Principal adds them to.
    const vp = await as(principalA)
      .post(main('/staff'), { fullName: 'Meera Kulkarni', staffType: 'vice_principal' })
      .expect(201);
    expect(vp.body.credentials.username).toBe('SCH9001VP0001');
    expect(vp.body.schoolId).toBe(SCHOOL_A);
  });

  it('refuses an Admin who tries to add an Admin or a Vice Principal', async () => {
    for (const staffType of ['admin', 'vice_principal']) {
      const res = await as(adminAuth)
        .post(a('/staff'), { fullName: 'Not allowed', staffType })
        .expect(403);
      expect(res.body.error.code).toBe('forbidden');
    }
  });

  it("numbers each school's accounts on their own", async () => {
    const res = await as(principalB)
      .post(`/v1/schools/${SCHOOL_B}/staff`, { fullName: 'Admin B', staffType: 'admin' })
      .expect(201);
    expect(res.body.credentials.username).toBe('SCH9002A0001');
    const vp = await as(principalB)
      .post(`/v1/schools/${SCHOOL_B}/staff`, { fullName: 'VP B', staffType: 'vice_principal' })
      .expect(201);
    expect(vp.body.credentials.username).toBe('SCH9002VP0001');
  });
});

describe('first sign-in with a temporary password', () => {
  it('signs in with the username in any case and must set a new password', async () => {
    const res = await as(principalA)
      .post(a('/staff'), { fullName: 'Case Test', staffType: 'vice_principal' })
      .expect(201);
    const { username, temporaryPassword } = res.body.credentials;
    const signedIn = await login(username.toLowerCase(), temporaryPassword).expect(200);
    expect(signedIn.body.mustChangePassword).toBe(true);
    const seen = await owner.query(`SELECT last_login_at FROM users WHERE username = $1`, [
      username.toLowerCase(),
    ]);
    expect(seen.rows[0].last_login_at).toBeInstanceOf(Date);
    const me = await as(`Bearer ${signedIn.body.accessToken}`).get('/v1/me').expect(200);
    expect(me.body).toMatchObject({ username, mustChangePassword: true });
    expect(me.body.schools[0].permissions).toContain('students.read');

    const auth = `Bearer ${signedIn.body.accessToken}`;
    const wrong = await as(auth)
      .post('/v1/me/password', { currentPassword: 'AAAAAA', newPassword: NEW_PASSWORD })
      .expect(400);
    expect(wrong.body.error.code).toBe('wrong_password');
    await as(auth)
      .post('/v1/me/password', { currentPassword: temporaryPassword, newPassword: 'short' })
      .expect(400);
    await as(auth)
      .post('/v1/me/password', { currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })
      .expect(204);

    await login(username, temporaryPassword).expect(401);
    const again = await login(username, NEW_PASSWORD).expect(200);
    expect(again.body.mustChangePassword).toBe(false);
    // Any later change needs step-up verification, which is not built yet.
    await as(`Bearer ${again.body.accessToken}`)
      .post('/v1/me/password', { currentPassword: NEW_PASSWORD, newPassword: 'another-password-1' })
      .expect(501);
  });

  it('does not let an OTP sign-in reach a username account (it has no phone)', async () => {
    const { rows } = await owner.query(
      `SELECT count(*)::int AS n FROM users WHERE username IS NOT NULL AND phone IS NOT NULL`,
    );
    expect(rows[0].n).toBe(0);
  });
});

describe('academic setup', () => {
  it('creates a year, its timings, classes with sections, and subjects', async () => {
    // Since 2026-12-09 the Admin asks through approvals (setup_change); the Principal writes.
    await as(adminAuth)
      .post(a('/academic-years'), { name: 'X', startsOn: '2026-04-01', endsOn: '2027-03-31' })
      .expect(403);
    const year = await as(principalA)
      .post(a('/academic-years'), {
        name: '2026–27',
        startsOn: '2026-04-01',
        endsOn: '2027-03-31',
        status: 'active',
      })
      .expect(201);
    yearId = year.body.id;
    expect(year.body).toMatchObject({ startsOn: '2026-04-01', status: 'active' });
    await as(principalA)
      .post(a('/academic-years'), { name: 'Bad', startsOn: '2027-03-31', endsOn: '2026-04-01' })
      .expect(400);

    const tooLong = await as(principalA)
      .put(a(`/academic-years/${yearId}/timings`), {
        workingDays: [1, 2, 3, 4, 5, 6],
        dayStart: '08:00',
        dayEnd: '10:00',
        periodMinutes: 45,
        periodCount: 8,
      })
      .expect(400);
    expect(tooLong.body.error.code).toBe('periods_do_not_fit');
    const timings = await as(principalA)
      .put(a(`/academic-years/${yearId}/timings`), {
        workingDays: [6, 1, 2, 3, 4, 5],
        dayStart: '08:10',
        dayEnd: '14:00',
        periodMinutes: 45,
        periodCount: 7,
      })
      .expect(200);
    expect(timings.body).toMatchObject({ workingDays: [1, 2, 3, 4, 5, 6], dayStart: '08:10' });

    const bulk = await as(principalA)
      .post(a('/classes/bulk'), {
        academicYearId: yearId,
        classes: [
          { name: 'Class 8', grade: 8 },
          { name: 'Class 9', grade: 9 },
        ],
        sectionNames: ['A', 'B'],
      })
      .expect(201);
    expect(bulk.body).toEqual({ classesCreated: 2, sectionsCreated: 4 });
    // Running it again creates nothing twice.
    const again = await as(principalA)
      .post(a('/classes/bulk'), {
        academicYearId: yearId,
        classes: [{ name: 'Class 8', grade: 8 }],
        sectionNames: ['A', 'B', 'C'],
      })
      .expect(201);
    expect(again.body).toEqual({ classesCreated: 0, sectionsCreated: 1 });

    const sections = await as(principalA)
      .get(a(`/sections?academicYearId=${yearId}`))
      .expect(200);
    expect(
      sections.body.items.map(
        (s: { className: string; name: string }) => `${s.className}-${s.name}`,
      ),
    ).toEqual(['Class 8-A', 'Class 8-B', 'Class 8-C', 'Class 9-A', 'Class 9-B']);
    sectionA8 = sections.body.items[0].id;

    const math = await as(principalA)
      .post(a('/subjects'), { name: 'Mathematics', code: 'MATH' })
      .expect(201);
    await as(principalA).post(a('/subjects'), { name: 'Maths again', code: 'MATH' }).expect(409);
    const classes = await as(principalA).get(a('/classes')).expect(200);
    const class8 = classes.body.items[0].id;
    const set = await as(principalA)
      .put(a(`/classes/${class8}/subjects`), { subjectIds: [math.body.id] })
      .expect(200);
    expect(set.body.items).toEqual([expect.objectContaining({ code: 'MATH' })]);
  });

  it('lets every staff member read the setup but only the Principal change it', async () => {
    const teacher = await as(adminAuth)
      .post(a('/staff'), { fullName: 'Rahul Deshmukh', staffType: 'teaching' })
      .expect(201);
    expect(teacher.body.credentials.username).toBe('SCH9001TS0001');
    const teacherAuth = await activate('SCH9001TS0001', teacher.body.credentials.temporaryPassword);
    await as(teacherAuth).get(a('/classes')).expect(200);
    await as(teacherAuth).post(a('/classes'), { name: 'Class 10', grade: 10 }).expect(403);
    await as(teacherAuth).get(a('/staff')).expect(403);
    await as(teacherAuth).post(a('/students'), { fullName: 'X', admissionNumber: '1' }).expect(403);
    // Names of colleagues without their contact details.
    const directory = await as(teacherAuth).get(a('/staff-directory')).expect(200);
    expect(directory.body.items).toEqual(
      expect.arrayContaining([
        {
          id: expect.any(String),
          fullName: 'Rahul Deshmukh',
          staffType: 'teaching',
          designation: null,
        },
      ]),
    );
    expect(JSON.stringify(directory.body)).not.toContain('mobile');
    const mine = await as(teacherAuth).get(a('/staff/me')).expect(200);
    expect(mine.body.staff).toMatchObject({
      fullName: 'Rahul Deshmukh',
      username: 'SCH9001TS0001',
    });
  });
});

describe('non-teaching staff and designations', () => {
  it('needs an active designation of this school', async () => {
    const missing = await as(adminAuth)
      .post(a('/staff'), { fullName: 'Prakash Wagh', staffType: 'non_teaching' })
      .expect(400);
    expect(missing.body.error.code).toBe('designation_required');

    const lab = await as(adminAuth)
      .post(a('/staff-designations'), { name: 'Lab assistant' })
      .expect(201);
    await as(adminAuth).post(a('/staff-designations'), { name: 'LAB ASSISTANT' }).expect(409);
    const other = await as(principalB)
      .post(`/v1/schools/${SCHOOL_B}/staff-designations`, { name: 'Librarian' })
      .expect(201);
    await as(adminAuth)
      .post(a('/staff'), { fullName: 'X', staffType: 'non_teaching', designationId: other.body.id })
      .expect(400);

    const res = await as(adminAuth)
      .post(a('/staff'), {
        fullName: 'Prakash Wagh',
        staffType: 'non_teaching',
        designationId: lab.body.id,
      })
      .expect(201);
    expect(res.body.credentials.username).toBe('SCH9001NTS0001');
    expect(res.body.staff.designation).toEqual({ id: lab.body.id, name: 'Lab assistant' });
  });
});

describe('students', () => {
  it('admits and enrols a student; the first username is SCH9001S0001', async () => {
    const res = await as(adminAuth)
      .post(a('/students'), {
        fullName: 'Aarav Bhoyar',
        admissionNumber: 'ADM-2026-001',
        gender: 'male',
        dateOfBirth: '2013-05-14',
        guardianPhone: '98765 00011',
        sectionId: sectionA8,
        rollNumber: 1,
      })
      .expect(201);
    expect(res.body.credentials.username).toBe('SCH9001S0001');
    expect(res.body.student).toMatchObject({
      status: 'active',
      dateOfBirth: '2013-05-14',
      guardianPhone: '+919876500011',
      enrollment: { sectionId: sectionA8, rollNumber: 1, className: 'Class 8', sectionName: 'A' },
    });
    await as(adminAuth)
      .post(a('/students'), { fullName: 'Copy', admissionNumber: 'ADM-2026-001' })
      .expect(409);
    await as(adminAuth)
      .post(a('/students'), {
        fullName: 'Same roll',
        admissionNumber: 'ADM-2026-002',
        sectionId: sectionA8,
        rollNumber: 1,
      })
      .expect(409);
    // A failed admission leaves no account behind.
    const { rows } = await owner.query(
      `SELECT count(*)::int AS n FROM users WHERE username LIKE 'sch9001s%'`,
    );
    expect(rows[0].n).toBe(1);
  });

  it('never repeats a username, even when Admins add students at the same moment', async () => {
    const results = await Promise.all(
      Array.from({ length: 6 }, (_, i) =>
        as(adminAuth)
          .post(a('/students'), { fullName: `Parallel ${i}`, admissionNumber: `PAR-${i}` })
          .expect(201),
      ),
    );
    const names = results.map((r) => r.body.credentials.username as string);
    expect(new Set(names).size).toBe(6);
    for (const name of names) {
      expect(name).toMatch(/^SCH9001S\d{4}$/);
    }
  });

  it('refuses a section of another school', async () => {
    const yearB = await as(principalB)
      .post(`/v1/schools/${SCHOOL_B}/academic-years`, {
        name: '2026–27',
        startsOn: '2026-04-01',
        endsOn: '2027-03-31',
      })
      .expect(201);
    await as(principalB)
      .post(`/v1/schools/${SCHOOL_B}/classes/bulk`, {
        academicYearId: yearB.body.id,
        classes: [{ name: 'Class 1', grade: 1 }],
        sectionNames: ['A'],
      })
      .expect(201);
    const sectionsB = await as(principalB).get(`/v1/schools/${SCHOOL_B}/sections`).expect(200);
    const res = await as(adminAuth)
      .post(a('/students'), {
        fullName: 'Wrong school',
        admissionNumber: 'WS-1',
        sectionId: sectionsB.body.items[0].id,
      })
      .expect(400);
    expect(res.body.error.code).toBe('invalid_section');
  });

  it('lists students of a section and finds them by name', async () => {
    const bySection = await as(adminAuth)
      .get(a(`/students?sectionId=${sectionA8}`))
      .expect(200);
    expect(bySection.body.items.map((s: { fullName: string }) => s.fullName)).toEqual([
      'Aarav Bhoyar',
    ]);
    const byName = await as(adminAuth).get(a('/students?q=aarav')).expect(200);
    expect(byName.body.items).toHaveLength(1);
  });
});

describe('password reset and deactivation', () => {
  it('Admin resets a teacher: the new temporary password works, the old password does not', async () => {
    const list = await as(adminAuth).get(a('/staff?staffType=teaching')).expect(200);
    const teacher = list.body.items[0];
    const res = await as(adminAuth)
      .post(a(`/staff/${teacher.id}/reset-password`), { reason: 'Forgot it' })
      .expect(201);
    expect(res.body.credentials).toEqual({
      username: 'SCH9001TS0001',
      temporaryPassword: TEMP,
    });
    await login('SCH9001TS0001', NEW_PASSWORD).expect(401);
    const signedIn = await login('SCH9001TS0001', res.body.credentials.temporaryPassword).expect(
      200,
    );
    expect(signedIn.body.mustChangePassword).toBe(true);
  });

  it('only the Principal resets an Admin or Vice Principal', async () => {
    const list = await as(adminAuth).get(a('/staff?staffType=vice_principal')).expect(200);
    await as(adminAuth)
      .post(a(`/staff/${list.body.items[0].id}/reset-password`))
      .expect(403);
    await as(principalA)
      .post(a(`/staff/${list.body.items[0].id}/reset-password`))
      .expect(201);
  });

  it("cannot reset another school's account", async () => {
    const list = await as(principalB).get(`/v1/schools/${SCHOOL_B}/staff`).expect(200);
    await as(adminAuth)
      .post(a(`/staff/${list.body.items[0].id}/reset-password`))
      .expect(404);
  });

  it('a deactivated staff member loses access to the school', async () => {
    const lab = await as(adminAuth).get(a('/staff?staffType=non_teaching')).expect(200);
    const staff = lab.body.items[0];
    const reset = await as(adminAuth)
      .post(a(`/staff/${staff.id}/reset-password`))
      .expect(201);
    const staffAuth = await activate(staff.username, reset.body.credentials.temporaryPassword);
    await as(staffAuth).get(a('')).expect(200);

    await as(adminAuth)
      .patch(a(`/staff/${staff.id}`), { status: 'inactive' })
      .expect(200);
    await as(staffAuth).get(a('')).expect(404);
    await as(adminAuth)
      .patch(a(`/staff/${staff.id}`), { status: 'active' })
      .expect(200);
    await as(staffAuth).get(a('')).expect(200);
  });
});

describe('teacher profile and issuer-chosen passwords', () => {
  it('stores gender, subjects and the class-teacher section; one class teacher per section', async () => {
    const subjects = (await as(adminAuth).get(a('/subjects')).expect(200)).body.items as {
      id: string;
      name: string;
    }[];
    const pick = subjects.slice(0, 2).map((x) => x.id);
    const res = await as(adminAuth)
      .post(a('/staff'), {
        fullName: 'Swati Barapatre',
        staffType: 'teaching',
        gender: 'female',
        subjectIds: pick,
        classTeacherOfSectionId: sectionA8,
      })
      .expect(201);
    expect(res.body.staff).toMatchObject({ gender: 'female', classTeacherSectionId: sectionA8 });
    expect(res.body.staff.subjects.map((x: { id: string }) => x.id).sort()).toEqual(
      [...pick].sort(),
    );

    await as(adminAuth)
      .post(a('/staff'), {
        fullName: 'Second CT',
        staffType: 'teaching',
        classTeacherOfSectionId: sectionA8,
      })
      .expect(409);
    // Principal may add an Admin, but an Admin has no subjects.
    await as(principalA)
      .post(a('/staff'), { fullName: 'Lab', staffType: 'admin', subjectIds: pick })
      .expect(400);

    const upd = await as(adminAuth)
      .patch(a(`/staff/${res.body.staff.id as string}`), {
        subjectIds: [pick[0]],
        classTeacherOfSectionId: null,
      })
      .expect(200);
    expect(upd.body.subjects).toHaveLength(1);
    expect(upd.body.classTeacherSectionId).toBeNull();
  });

  it('resets to a password the Admin chose; it is still temporary', async () => {
    const list = await as(adminAuth).get(a('/staff?staffType=teaching&q=swati')).expect(200);
    const t = list.body.items[0];
    await as(adminAuth)
      .post(a(`/staff/${t.id as string}/reset-password`), { password: 'short' })
      .expect(400);
    // Exactly 6 letters and digits with a capital, a small letter and a digit.
    for (const password of ['abc123', 'ABC123', 'Abcdef', 'Abc1234', 'Ab12_c']) {
      const refused = await as(adminAuth)
        .post(a(`/staff/${t.id as string}/reset-password`), { password })
        .expect(400);
      expect(refused.body.error.details[0]).toMatch(/exactly 6/);
    }
    const res = await as(adminAuth)
      .post(a(`/staff/${t.id as string}/reset-password`), { password: 'Kp7mQ2' })
      .expect(201);
    expect(res.body.credentials.temporaryPassword).toBe('Kp7mQ2');
    const signedIn = await login(t.username, 'Kp7mQ2').expect(200);
    expect(signedIn.body.mustChangePassword).toBe(true);
  });
});

describe('mandatory password change at first sign-in', () => {
  it('blocks every role from protected routes until the temporary password is changed', async () => {
    const designations = await as(principalA).get(a('/staff-designations')).expect(200);
    const designationId = designations.body.items.find(
      (d: { status: string }) => d.status === 'active',
    ).id;
    const created = [
      await as(principalA).post(a('/staff'), {
        fullName: 'First Login VP',
        staffType: 'vice_principal',
      }),
      await as(principalA).post(main('/staff'), {
        fullName: 'First Login Admin',
        staffType: 'admin',
      }),
      await as(principalA).post(a('/staff'), {
        fullName: 'First Login Teacher',
        staffType: 'teaching',
      }),
      await as(principalA).post(a('/staff'), {
        fullName: 'First Login Staff',
        staffType: 'non_teaching',
        designationId,
      }),
      await as(principalA).post(a('/students'), {
        fullName: 'First Login Student',
        admissionNumber: 'FL-0001',
      }),
    ];
    for (const res of created) {
      expect(res.status).toBe(201);
      const own = (path: string) =>
        `/v1/schools/${(res.body.schoolId as string | undefined) ?? HOME}${path}`;
      const { username, temporaryPassword } = res.body.credentials;
      const first = await login(username, temporaryPassword).expect(200);
      expect(first.body.mustChangePassword).toBe(true);
      const auth = `Bearer ${first.body.accessToken as string}`;

      // Students: school data, other /me routes and the directory all refused until the change.
      // Staff may skip the change until the temporary password expires (user decision 2026-12-12).
      const isStudent = res.body.student !== undefined;
      for (const path of [
        own(''),
        own('/staff-directory'),
        '/v1/me/sessions',
        '/v1/directory/schools?q=school',
      ]) {
        if (isStudent) {
          const refused = await as(auth).get(path).expect(403);
          expect(refused.body.error.code).toBe('password_change_required');
        } else if (path !== '/v1/directory/schools?q=school') {
          await as(auth).get(path).expect(200);
        }
      }
      // Still allowed: read itself, and set the password.
      await as(auth).get('/v1/me').expect(200);
      await as(auth)
        .post('/v1/me/password', { currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })
        .expect(204);

      // The flag is cleared, only the argon2id hash is stored, and the same session goes on.
      const { rows } = await owner.query(
        `SELECT c.must_change_password, c.password_hash FROM credentials c
         JOIN users u ON u.id = c.user_id WHERE u.username = $1`,
        [username.toLowerCase()],
      );
      expect(rows[0].must_change_password).toBe(false);
      expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
      expect(rows[0].password_hash).not.toContain(NEW_PASSWORD);
      await as(auth).get(own('')).expect(200);

      // Normal sign-in afterwards: new password only, no change asked.
      await login(username, temporaryPassword).expect(401);
      const again = await login(username, NEW_PASSWORD).expect(200);
      expect(again.body.mustChangePassword).toBe(false);
      await as(`Bearer ${again.body.accessToken as string}`)
        .get(own(''))
        .expect(200);
    }
  }, 60_000);

  it('a reset puts the account back on a temporary password, and blocks a student again', async () => {
    const list = await as(principalA).get(a('/staff?q=first login teacher')).expect(200);
    const teacher = list.body.items[0];
    const reset = await as(principalA)
      .post(a(`/staff/${teacher.id as string}/reset-password`))
      .expect(201);
    const signedIn = await login(teacher.username, reset.body.credentials.temporaryPassword).expect(
      200,
    );
    expect(signedIn.body.mustChangePassword).toBe(true);
    // Staff may go on with the temporary password (skip), until it expires.
    await as(`Bearer ${signedIn.body.accessToken as string}`)
      .get(a(''))
      .expect(200);

    const students = await as(principalA).get(a('/students?q=first login student')).expect(200);
    const studentReset = await as(principalA)
      .post(a(`/students/${students.body.items[0].id as string}/reset-password`))
      .expect(201);
    const { username, temporaryPassword } = studentReset.body.credentials;
    const student = await login(username, temporaryPassword).expect(200);
    expect(student.body.mustChangePassword).toBe(true);
    const refused = await as(`Bearer ${student.body.accessToken as string}`)
      .get(a(''))
      .expect(403);
    expect(refused.body.error.code).toBe('password_change_required');
  });
});

describe('database guards on account issuing', () => {
  it('refuses school_issue_account() for an actor without the permission', async () => {
    const { rows } = await owner.query<{ id: string }>(
      `SELECT user_id AS id FROM staff WHERE staff_type = 'teaching' LIMIT 1`,
    );
    const teacher = rows[0]!.id;
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.school_id', ${SCHOOL_A}, true)`;
        await tx.$queryRaw`SELECT school_issue_account(gen_random_uuid(), 's'::username_kind,
          'Sneaky', '$argon2id$v=19$m=19456,t=2,p=1$x$y', ${teacher}::uuid, 'students.manage')`;
      }),
    ).rejects.toThrow(/may not issue accounts/);
  });

  it('refuses school_issue_account() outside a school context', async () => {
    await expect(
      prisma.$queryRaw`SELECT school_issue_account(gen_random_uuid(), 's'::username_kind,
        'Sneaky', '$argon2id$v=19$m=19456,t=2,p=1$x$y', ${PRINCIPAL_A}::uuid, 'students.manage')`,
    ).rejects.toThrow(/no school context/);
  });
});

/** An Admin workspace as the 2026-12-03 code opened it (existing ones stay), in school A's context. */
async function legacyWorkspace(name: string): Promise<string> {
  const ws = (await owner.query<{ id: string }>(`SELECT gen_random_uuid() AS id`)).rows[0]!.id;
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.school_id', ${SCHOOL_A}, true)`;
    await tx.$queryRaw`SELECT school_open_admin_workspace(${ws}::uuid, ${name},
      ${PRINCIPAL_A}::uuid, ARRAY[${PRINCIPAL_A}::uuid], ARRAY[gen_random_uuid()])`;
  });
  return ws;
}

describe("Admins share the Principal's school", () => {
  it('both Admins see the same school data; nothing reaches school B', async () => {
    const one = await as(adminAuth).get(a('/students')).expect(200);
    expect(one.body.items.length).toBeGreaterThan(0);
    const two = await as(admin2Auth).get(a('/students')).expect(200);
    expect(two.body.items).toEqual(one.body.items);
    const studentId = one.body.items[0].id as string;
    await as(principalB).get(`/v1/schools/${SCHOOL_B}/students/${studentId}`).expect(404);
    await as(adminAuth).get(`/v1/schools/${SCHOOL_B}/students`).expect(404);
    const seen = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.school_id', ${SCHOOL_B}, true)`;
      return tx.student.count({ where: { id: studentId } });
    });
    expect(seen).toBe(0);
  });

  it('lists only school A for the Admin and the Principal', async () => {
    const me = await as(principalA).get('/v1/me').expect(200);
    expect(me.body.schools.map((x: { schoolId: string }) => x.schoolId)).toEqual([SCHOOL_A]);
    const admin = await as(adminAuth).get('/v1/me').expect(200);
    expect(admin.body.schools.map((x: { schoolId: string }) => x.schoolId)).toEqual([SCHOOL_A]);
  });

  it('adds no Admin inside an older Admin workspace', async () => {
    const ws = await legacyWorkspace('Old workspace');
    const res = await as(principalA)
      .post(`/v1/schools/${ws}/staff`, { fullName: 'Nested Admin', staffType: 'admin' })
      .expect(409);
    expect(res.body.error.code).toBe('main_school_only');
    // The Principal still opens it (school switcher).
    const me = await as(principalA).get('/v1/me').expect(200);
    const schools = me.body.schools as { schoolId: string; parentSchoolId: string | null }[];
    expect(schools.find((x) => x.schoolId === ws)?.parentSchoolId).toBe(SCHOOL_A);
    await as(principalA).get(`/v1/schools/${ws}/staff`).expect(200);
  });

  it('refuses school_open_admin_workspace() for anyone but a principal of the main school', async () => {
    const { rows } = await owner.query<{ id: string }>(
      `SELECT user_id AS id FROM staff WHERE school_id = $1 AND staff_type = 'admin' LIMIT 1`,
      [SCHOOL_A],
    );
    const adminUser = rows[0]!.id;
    const ws = await legacyWorkspace('Another workspace');
    const open = (school: string, actor: string) =>
      prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.school_id', ${school}, true)`;
        await tx.$queryRaw`SELECT school_open_admin_workspace(gen_random_uuid(), 'Sneaky',
          ${actor}::uuid, ARRAY[${actor}::uuid], ARRAY[gen_random_uuid()])`;
      });
    await expect(open(SCHOOL_A, adminUser)).rejects.toThrow(/may not add Admin workspaces/);
    await expect(open(ws, PRINCIPAL_A)).rejects.toThrow(/added from the main school/);
    await expect(open(SCHOOL_B, PRINCIPAL_A)).rejects.toThrow(/may not add Admin workspaces/);
    await expect(
      prisma.$queryRaw`SELECT school_open_admin_workspace(gen_random_uuid(), 'Sneaky',
        ${PRINCIPAL_A}::uuid, ARRAY[${PRINCIPAL_A}::uuid], ARRAY[gen_random_uuid()])`,
    ).rejects.toThrow(/no school context/);
  });
});

describe('pre-primary classes', () => {
  it('accepts Nursery, LKG and UKG, lists them before Class 1', async () => {
    const bulk = await as(principalA)
      .post(a('/classes/bulk'), {
        academicYearId: yearId,
        classes: [
          { name: 'UKG', grade: 0 },
          { name: 'Nursery', grade: -2 },
          { name: 'LKG', grade: -1 },
          { name: 'Class 1', grade: 1 },
        ],
        sectionNames: ['A'],
      })
      .expect(201);
    expect(bulk.body.classesCreated).toBe(4);
    const list = await as(principalA).get(a('/classes')).expect(200);
    const names = list.body.items.map((c: { name: string }) => c.name);
    expect(names.slice(0, 4)).toEqual(['Nursery', 'LKG', 'UKG', 'Class 1']);
    await as(principalA).post(a('/classes'), { name: 'Bad', grade: -3 }).expect(400);
  });
});
