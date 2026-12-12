/**
 * Staff accounts rules decided by the user on 2026-12-12:
 * - the Vice Principal adds no staff at all: POST /staff and the staff-addition approval types are
 *   403 for a VP; the Admin and the Principal still add staff;
 * - password resets go down the hierarchy only: the Principal resets Admins and Vice Principals
 *   (and, as before, teachers, non-teaching staff and students); the Admin resets teaching and
 *   non-teaching staff and students; the Vice Principal resets nobody; nobody resets their own
 *   level or above;
 * - "Set your password" is optional for staff and students: they may use the school on the
 *   temporary password until it expires (POST /me/password/skip records the choice).
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0a9-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL = id('c71');
const PRINCIPAL = id('c72');
const NEW_PASSWORD = 'my-own-password-123';

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
let principal: string;
let designationId: string;

const http = () => request(app.getHttpServer());
const as = (auth: string) => ({
  get: (path: string) => http().get(path).set('Authorization', auth),
  post: (path: string, body: object = {}) =>
    http().post(path).set('Authorization', auth).send(body),
});
const s = (path: string) => `/v1/schools/${SCHOOL}${path}`;
const login = (identifier: string, password: string) =>
  http().post('/v1/auth/login').send({ identifier, password });

type Account = { id: string; username: string; temporaryPassword: string };
const accounts: Record<string, Account> = {};
const tokens: Record<string, string> = {};

/** Signs in with the temporary password, sets the user's own, returns a token. */
async function activate(a: Account): Promise<string> {
  const first = await login(a.username, a.temporaryPassword).expect(200);
  await as(`Bearer ${first.body.accessToken as string}`)
    .post('/v1/me/password', { currentPassword: a.temporaryPassword, newPassword: NEW_PASSWORD })
    .expect(204);
  const again = await login(a.username, NEW_PASSWORD).expect(200);
  return `Bearer ${again.body.accessToken as string}`;
}

async function addStaff(key: string, body: object) {
  const res = await as(principal).post(s('/staff'), body).expect(201);
  accounts[key] = { id: res.body.staff.id, ...res.body.credentials };
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES ('${SCHOOL}', 'School H', 'sch9701', now());
    INSERT INTO users (id, full_name, phone, updated_at) VALUES
      ('${PRINCIPAL}', 'Principal H', '+919000000771', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL}', '${PRINCIPAL}', 'principal', 'active', now());
  `);
  const { rows } = await owner.query<{ id: string }>(`
    INSERT INTO staff_designations (id, school_id, name, updated_at)
    VALUES (gen_random_uuid(), '${SCHOOL}', 'Clerk', now()) RETURNING id`);
  designationId = rows[0]!.id;
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
  principal = await bearer(app, PRINCIPAL);

  await addStaff('admin', { fullName: 'Admin One', staffType: 'admin' });
  await addStaff('admin2', { fullName: 'Admin Two', staffType: 'admin' });
  await addStaff('vp', { fullName: 'Vice One', staffType: 'vice_principal' });
  await addStaff('vp2', { fullName: 'Vice Two', staffType: 'vice_principal' });
  await addStaff('teacher', { fullName: 'Teacher One', staffType: 'teaching' });
  await addStaff('nts', { fullName: 'Clerk One', staffType: 'non_teaching', designationId });
  const stu = await as(principal)
    .post(s('/students'), { fullName: 'Student One', admissionNumber: 'H-0001' })
    .expect(201);
  accounts.student = { id: stu.body.student.id, ...stu.body.credentials };
  for (const key of ['admin', 'vp']) {
    tokens[key] = await activate(accounts[key]!);
  }
}, 60_000);

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('the Vice Principal adds no staff', () => {
  it('refuses POST /staff for every staff type', async () => {
    for (const body of [
      { fullName: 'VP Teacher', staffType: 'teaching' },
      { fullName: 'VP Clerk', staffType: 'non_teaching', designationId },
      { fullName: 'VP Admin', staffType: 'admin' },
      { fullName: 'VP Vice', staffType: 'vice_principal' },
    ]) {
      const res = await as(tokens.vp!).post(s('/staff'), body).expect(403);
      expect(res.body.error.code).toBe('forbidden');
    }
  });

  it('refuses teacher and non-teaching staff addition requests', async () => {
    for (const body of [
      {
        type: 'teacher_addition',
        title: 'Teacher addition',
        payload: { fullName: 'VP Teacher', staffType: 'teaching', gender: 'female' },
      },
      {
        type: 'non_teaching_staff_addition',
        title: 'Non-teaching staff addition',
        payload: { fullName: 'VP Clerk', staffType: 'non_teaching', designationId },
      },
    ]) {
      await as(tokens.vp!).post(s('/approvals'), body).expect(403);
    }
    // Nothing was made: no account and no request.
    const { rows } = await owner.query(
      `SELECT 1 FROM users WHERE full_name IN ('VP Teacher', 'VP Clerk')
       UNION ALL SELECT 1 FROM approval_requests WHERE school_id = '${SCHOOL}'`,
    );
    expect(rows).toHaveLength(0);
  });

  it('the Admin and the Principal still add staff', async () => {
    await as(tokens.admin!)
      .post(s('/approvals'), {
        type: 'teacher_addition',
        title: 'Teacher addition',
        payload: { fullName: 'Admin Teacher', staffType: 'teaching', gender: 'male' },
      })
      .expect(201);
    await as(principal)
      .post(s('/staff'), { fullName: 'Principal Teacher', staffType: 'teaching' })
      .expect(201);
    await as(principal)
      .post(s('/staff'), { fullName: 'Principal Clerk', staffType: 'non_teaching', designationId })
      .expect(201);
  });
});

describe('password reset hierarchy', () => {
  const staffReset = (key: string) => s(`/staff/${accounts[key]!.id}/reset-password`);
  const studentReset = () => s(`/students/${accounts.student!.id}/reset-password`);

  it('the Principal resets Admins and Vice Principals (and, as before, staff and students)', async () => {
    for (const path of [
      staffReset('admin2'),
      staffReset('vp2'),
      staffReset('teacher'),
      staffReset('nts'),
      studentReset(),
    ]) {
      const res = await as(principal).post(path, { reason: 'Forgot it' }).expect(201);
      expect(res.body.credentials.temporaryPassword).toEqual(expect.any(String));
    }
  });

  it('the Admin resets teaching and non-teaching staff and students', async () => {
    for (const path of [staffReset('teacher'), staffReset('nts'), studentReset()]) {
      const res = await as(tokens.admin!).post(path).expect(201);
      // The new temporary password signs in; only its hash is stored.
      const signedIn = await login(
        res.body.credentials.username,
        res.body.credentials.temporaryPassword,
      ).expect(200);
      expect(signedIn.body.mustChangePassword).toBe(true);
    }
  });

  it('the Admin resets no Admin (not even their own account) and no Vice Principal', async () => {
    for (const key of ['admin', 'admin2', 'vp', 'vp2']) {
      const res = await as(tokens.admin!).post(staffReset(key)).expect(403);
      expect(res.body.error.code).toBe('forbidden');
    }
  });

  it('the Vice Principal resets nobody', async () => {
    for (const path of [
      staffReset('admin'),
      staffReset('vp'),
      staffReset('vp2'),
      staffReset('teacher'),
      staffReset('nts'),
      studentReset(),
    ]) {
      await as(tokens.vp!).post(path).expect(403);
    }
  });

  it('nobody resets the Principal: the Principal has no staff record and no password', async () => {
    const { rows } = await owner.query(
      `SELECT 1 FROM staff WHERE user_id = '${PRINCIPAL}'
       UNION ALL SELECT 1 FROM credentials WHERE user_id = '${PRINCIPAL}'`,
    );
    expect(rows).toHaveLength(0);
  });

  it('a refused reset changes nothing: the old password still works', async () => {
    await as(tokens.admin!).post(staffReset('vp')).expect(403);
    await login(accounts.vp!.username, NEW_PASSWORD).expect(200);
  });
});

describe('optional first password change for staff and students', () => {
  it('staff on a temporary password use the school and may skip, audited', async () => {
    await addStaff('fresh', { fullName: 'Fresh Teacher', staffType: 'teaching' });
    const a = accounts.fresh!;
    const first = await login(a.username, a.temporaryPassword).expect(200);
    expect(first.body.mustChangePassword).toBe(true);
    const auth = `Bearer ${first.body.accessToken as string}`;

    const me = await as(auth).get('/v1/me').expect(200);
    const expiresAt = new Date(me.body.temporaryPasswordExpiresAt as string).getTime();
    expect(expiresAt - Date.now()).toBeGreaterThan(6.9 * 24 * 3600 * 1000);
    expect(expiresAt - Date.now()).toBeLessThanOrEqual(7 * 24 * 3600 * 1000);

    await as(auth).post('/v1/me/password/skip').expect(204);
    await as(auth).get(s('')).expect(200);
    await as(auth).get(s('/staff-directory')).expect(200);
    const { rows } = await owner.query(
      `SELECT new_value FROM audit_logs WHERE action = 'account.password_change_skipped'
       AND actor_user_id = (SELECT id FROM users WHERE username = $1)`,
      [a.username.toLowerCase()],
    );
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows[0])).not.toContain(a.temporaryPassword);

    // Later, at the next first-sign-in step: the change still works with the temporary password.
    await as(auth)
      .post('/v1/me/password', { currentPassword: a.temporaryPassword, newPassword: NEW_PASSWORD })
      .expect(204);
    const after = await as(auth).get('/v1/me').expect(200);
    expect(after.body).toMatchObject({
      mustChangePassword: false,
      temporaryPasswordExpiresAt: null,
    });
  });

  it('an expired temporary password is refused again, skip included', async () => {
    await addStaff('late', { fullName: 'Late Teacher', staffType: 'teaching' });
    const a = accounts.late!;
    const first = await login(a.username, a.temporaryPassword).expect(200);
    const auth = `Bearer ${first.body.accessToken as string}`;
    await as(auth).get(s('')).expect(200);
    await owner.query(
      `UPDATE credentials SET temp_password_issued_at = now() - interval '8 days'
       WHERE user_id = (SELECT id FROM users WHERE username = $1)`,
      [a.username.toLowerCase()],
    );
    const refused = await as(auth).get(s('')).expect(403);
    expect(refused.body.error.code).toBe('password_change_required');
    await as(auth).post('/v1/me/password/skip').expect(403);
  });

  it('a staff login still waiting for approval may skip, and still reads nothing', async () => {
    const sent = await as(tokens.admin!)
      .post(s('/approvals'), {
        type: 'teacher_addition',
        title: 'Teacher addition',
        payload: { fullName: 'Waiting Teacher', staffType: 'teaching', gender: 'female' },
      })
      .expect(201);
    const { username, temporaryPassword } = sent.body.credentials;
    const first = await login(username, temporaryPassword).expect(200);
    const auth = `Bearer ${first.body.accessToken as string}`;
    await as(auth).post('/v1/me/password/skip').expect(204);
    await as(auth).get(s('')).expect(403);
  });

  it('students may skip too, audited, and read their own record', async () => {
    const res = await as(principal).post(s(`/students/${accounts.student!.id}/reset-password`));
    expect(res.status).toBe(201);
    const { username, temporaryPassword } = res.body.credentials;
    const first = await login(username, temporaryPassword).expect(200);
    expect(first.body.mustChangePassword).toBe(true);
    const auth = `Bearer ${first.body.accessToken as string}`;
    const me = await as(auth).get('/v1/me').expect(200);
    expect(me.body.temporaryPasswordExpiresAt).toEqual(expect.any(String));
    await as(auth).post('/v1/me/password/skip').expect(204);
    await as(auth).get('/v1/me/student').expect(200);
    await as(auth).get(s('/my-syllabi')).expect(200);
    const { rows } = await owner.query(
      `SELECT 1 FROM audit_logs WHERE action = 'account.password_change_skipped'
       AND actor_user_id = (SELECT id FROM users WHERE username = $1)`,
      [String(username).toLowerCase()],
    );
    expect(rows).toHaveLength(1);
  });

  it("a student's expired temporary password is refused, skip included", async () => {
    const res = await as(principal).post(s(`/students/${accounts.student!.id}/reset-password`));
    const { username, temporaryPassword } = res.body.credentials;
    const first = await login(username, temporaryPassword).expect(200);
    const auth = `Bearer ${first.body.accessToken as string}`;
    await owner.query(
      `UPDATE credentials SET temp_password_issued_at = now() - interval '8 days'
       WHERE user_id = (SELECT id FROM users WHERE username = $1)`,
      [String(username).toLowerCase()],
    );
    const refused = await as(auth).get('/v1/me/student').expect(403);
    expect(refused.body.error.code).toBe('password_change_required');
    await as(auth).post('/v1/me/password/skip').expect(403);
    await login(username, temporaryPassword).expect(401);
  });

  it('a staff member gets no access to a school where they are not staff', async () => {
    const first = await login(accounts.late!.username, accounts.late!.temporaryPassword);
    expect(first.status).toBe(401); // expired at sign-in too
    const other = id('c79');
    await owner.query(
      `INSERT INTO schools (id, name, code, updated_at) VALUES ('${other}', 'Other', 'sch9702', now())`,
    );
    await addStaff('third', { fullName: 'Third Teacher', staffType: 'teaching' });
    const t = await login(accounts.third!.username, accounts.third!.temporaryPassword).expect(200);
    const res = await as(`Bearer ${t.body.accessToken as string}`)
      .get(`/v1/schools/${other}`)
      .expect(403);
    expect(res.body.error.code).toBe('password_change_required');
  });
});
