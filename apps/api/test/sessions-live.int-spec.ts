/**
 * Security hardening M1: an access token works only while its session is live. Logout, revoking a
 * device, logout-all, an expired session and a disabled user take effect on the next request, not
 * when the 15-minute token runs out.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { PasswordService } from '../src/auth/password.service.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearerWithoutSession, createTestApp, session } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0a6-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL = id('5c1');
const PRIYA = id('5a1'); // principal, signs in with email + password
const OMAR = id('5a2'); // another user, for token/session mix-ups
const PW = 'priya-test-password-1'; // throwaway fixture password

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;

const http = () => request(app.getHttpServer());
const me = (token: string) => http().get('/v1/me').set('Authorization', `Bearer ${token}`);
const school = (token: string) =>
  http().get(`/v1/schools/${SCHOOL}`).set('Authorization', `Bearer ${token}`);
async function signIn(device: string) {
  const res = await http()
    .post('/v1/auth/login')
    .send({ identifier: 'priya@example.test', password: PW, deviceName: device })
    .expect(200);
  return res.body as { accessToken: string; refreshToken: string };
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const hash = await new PasswordService().hash(PW);
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES ('${SCHOOL}', 'School S', 'sch9301', now());
    INSERT INTO users (id, full_name, email, status, updated_at) VALUES
      ('${PRIYA}', 'Priya', 'priya@example.test', 'active', now()),
      ('${OMAR}', 'Omar', 'omar@example.test', 'active', now());
    INSERT INTO credentials (user_id, password_hash, password_changed_at, updated_at) VALUES
      ('${PRIYA}', '${hash}', now(), now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL}', '${PRIYA}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL}', '${OMAR}', 'principal', 'active', now());
  `);
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

afterEach(async () => {
  await owner.query(`UPDATE users SET status = 'active' WHERE id = '${PRIYA}'`);
});

describe('access tokens follow their session', () => {
  it('logout ends the access token at once, on /me and on school routes', async () => {
    const { accessToken } = await signIn('phone');
    await me(accessToken).expect(200);
    await school(accessToken).expect(200);
    await http().post('/v1/auth/logout').set('Authorization', `Bearer ${accessToken}`).expect(204);
    await me(accessToken).expect(401);
    await school(accessToken).expect(401);
  });

  it('revoking one device ends that device only', async () => {
    const phone = await signIn('phone');
    const laptop = await signIn('laptop');
    const list = await me(laptop.accessToken).expect(200);
    expect(list.body.id).toBe(PRIYA);
    const sessions = await http()
      .get('/v1/me/sessions')
      .set('Authorization', `Bearer ${laptop.accessToken}`)
      .expect(200);
    const phoneSession = (sessions.body.items as { id: string; deviceName: string }[]).find(
      (s) => s.deviceName === 'phone' && s.id === phone.refreshToken.split('.')[0],
    )!;
    await http()
      .delete(`/v1/me/sessions/${phoneSession.id}`)
      .set('Authorization', `Bearer ${laptop.accessToken}`)
      .expect(204);
    await me(phone.accessToken).expect(401);
    await me(laptop.accessToken).expect(200);
  });

  it('logout-all ends every access token of the user', async () => {
    const a = await signIn('a');
    const b = await signIn('b');
    await http()
      .post('/v1/auth/logout-all')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .expect(200);
    await me(a.accessToken).expect(401);
    await me(b.accessToken).expect(401);
  });

  it('a disabled user is signed out at once', async () => {
    const { accessToken } = await signIn('phone');
    await me(accessToken).expect(200);
    await owner.query(`UPDATE users SET status = 'disabled' WHERE id = '${PRIYA}'`);
    await me(accessToken).expect(401);
    await school(accessToken).expect(401);
  });

  it('an expired session ends its access token', async () => {
    const { accessToken, refreshToken } = await signIn('phone');
    await owner.query(
      `UPDATE sessions SET expires_at = now() - interval '1 second' WHERE id = '${refreshToken.split('.')[0]}'`,
    );
    await me(accessToken).expect(401);
  });

  it('a correctly signed token on a session that does not exist is refused', async () => {
    await http()
      .get('/v1/me')
      .set('Authorization', await bearerWithoutSession(app, PRIYA))
      .expect(401);
  });

  it("a token naming one user with another user's session is refused", async () => {
    const omar = await session(app, OMAR);
    const { AccessTokenService } = await import('../src/auth/access-token.service.js');
    const forged = await app
      .get(AccessTokenService)
      .sign({ userId: PRIYA, sessionId: omar.sessionId });
    await me(forged).expect(401);
    await me(omar.token).expect(200);
  });

  it('costs one session lookup per request, however many guards run', async () => {
    const { accessToken } = await signIn('phone');
    const spy = vi.spyOn(prisma, '$queryRaw');
    try {
      // School route: the global TemporaryPasswordGuard and SchoolAccessGuard both resolve it.
      await school(accessToken).expect(200);
      const lookups = spy.mock.calls.filter(([sql]) =>
        (sql as unknown as TemplateStringsArray).join('').includes('auth_session_active'),
      );
      expect(lookups).toHaveLength(1);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('password resets and changes end other sessions (M2)', () => {
  const principalAuth = async () => `Bearer ${(await signIn('principal')).accessToken}`;
  const a = (path: string) => `/v1/schools/${SCHOOL}${path}`;
  async function loginAs(identifier: string, password: string, device: string) {
    const res = await http()
      .post('/v1/auth/login')
      .send({ identifier, password, deviceName: device })
      .expect(200);
    return res.body as { accessToken: string; refreshToken: string };
  }
  const refreshStatus = async (refreshToken: string) =>
    (await http().post('/v1/auth/refresh').send({ refreshToken })).status;

  it("changing one's own temporary password ends every other session, keeps the current one", async () => {
    const principal = await principalAuth();
    const created = await http()
      .post(a('/staff'))
      .set('Authorization', principal)
      .send({ fullName: 'Meena Patil', staffType: 'teaching' })
      .expect(201);
    const { username, temporaryPassword } = created.body.credentials;
    const here = await loginAs(username, temporaryPassword, 'here');
    const other = await loginAs(username, temporaryPassword, 'other');

    await http()
      .post('/v1/me/password')
      .set('Authorization', `Bearer ${here.accessToken}`)
      .send({ currentPassword: temporaryPassword, newPassword: 'meena-own-password-1' })
      .expect(204);

    await me(here.accessToken).expect(200);
    await me(other.accessToken).expect(401);
    expect(await refreshStatus(other.refreshToken)).toBe(401);
    expect(await refreshStatus(here.refreshToken)).toBe(200);
  });

  it('a staff password reset by the Principal ends every session of that account', async () => {
    const principal = await principalAuth();
    const created = await http()
      .post(a('/staff'))
      .set('Authorization', principal)
      .send({ fullName: 'Kiran Joshi', staffType: 'teaching' })
      .expect(201);
    const staffId = created.body.staff.id as string;
    const { username, temporaryPassword } = created.body.credentials;
    const first = await loginAs(username, temporaryPassword, 'first');
    await http()
      .post('/v1/me/password')
      .set('Authorization', `Bearer ${first.accessToken}`)
      .send({ currentPassword: temporaryPassword, newPassword: 'kiran-own-password-1' })
      .expect(204);
    const second = await loginAs(username, 'kiran-own-password-1', 'second');
    await me(first.accessToken).expect(200);
    await me(second.accessToken).expect(200);

    await http()
      .post(a(`/staff/${staffId}/reset-password`))
      .set('Authorization', principal)
      .send({ reason: 'Phone stolen' })
      .expect(201);

    for (const s of [first, second]) {
      await me(s.accessToken).expect(401);
      expect(await refreshStatus(s.refreshToken)).toBe(401);
    }
    // The person who reset it stays signed in.
    await http().get('/v1/me').set('Authorization', principal).expect(200);
  });

  it('a student password reset ends every session of that student', async () => {
    const principal = await principalAuth();
    const created = await http()
      .post(a('/students'))
      .set('Authorization', principal)
      .send({ fullName: 'Aarav Kulkarni', admissionNumber: 'ADM-M2-1' })
      .expect(201);
    const { username, temporaryPassword } = created.body.credentials;
    const device = await loginAs(username, temporaryPassword, 'tablet');
    await me(device.accessToken).expect(200);

    await http()
      .post(a(`/students/${created.body.student.id as string}/reset-password`))
      .set('Authorization', principal)
      .send({})
      .expect(201);

    await me(device.accessToken).expect(401);
    expect(await refreshStatus(device.refreshToken)).toBe(401);
  });
});
