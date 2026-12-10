/**
 * Sign-in speed work (docs/login-performance.md): the single-statement credential read and the
 * single-statement session write must behave exactly like the transactions they replaced.
 */
import { Prisma } from '../src/generated/prisma/client.js';
import pg from 'pg';
import { PasswordService } from '../src/auth/password.service.js';
import { readAsUser } from '../src/database/school-context.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';
import request from 'supertest';
import type { NestExpressApplication } from '@nestjs/platform-express';

const id = (suffix: string) => `0192f0a6-0000-7000-8000-${suffix.padStart(12, '0')}`;
const ONE = id('f1');
const TWO = id('f2');
const PW = 'fast-path-password-1';

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const hash = await new PasswordService().hash(PW);
  await owner.query(`
    INSERT INTO users (id, full_name, email, status, updated_at) VALUES
      ('${ONE}', 'Fast One', 'one@example.test', 'active', now()),
      ('${TWO}', 'Fast Two', 'two@example.test', 'active', now());
    INSERT INTO credentials (user_id, password_hash, password_changed_at, updated_at) VALUES
      ('${ONE}', '${hash}', now(), now()), ('${TWO}', '${hash}', now(), now());`);
  prisma = appPrisma(1); // one connection: a leaked setting would show on the next statement
  app = await createTestApp(prisma);
});

afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await owner?.end();
});

const creds = (userId: string, own: boolean) =>
  readAsUser<{ user_id: string }>(
    prisma,
    userId,
    Prisma.sql`SELECT user_id FROM credentials WHERE user_id ${Prisma.raw(own ? '=' : '<>')} c.uid`,
  );

describe('readAsUser', () => {
  it('sees only the signed-in user rows (RLS applies)', async () => {
    expect(await creds(ONE, true)).toHaveLength(1);
    expect(await creds(ONE, false)).toHaveLength(0); // the other user's row stays hidden
  });

  it('does not leave app.user_id on the pooled connection', async () => {
    await creds(ONE, true);
    const [{ v }] = await prisma.$queryRaw<{ v: string | null }[]>`
      SELECT nullif(current_setting('app.user_id', true), '') AS v`;
    expect(v).toBeNull();
    expect(await prisma.$queryRaw`SELECT user_id FROM credentials`).toHaveLength(0);
  });

  it('refuses a non-UUID id', () => {
    expect(() => creds('x', true)).toThrow(/UUID/);
  });
});

describe('password sign-in writes', () => {
  it('records login time, session and audit entry together', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: 'one@example.test', password: PW, deviceName: 'Pixel' });
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: ONE, fullName: 'Fast One' });
    const sessionId = (res.body.refreshToken as string).split('.')[0];

    const { rows: u } = await owner.query('SELECT last_login_at FROM users WHERE id = $1', [ONE]);
    expect(u[0].last_login_at).toBeInstanceOf(Date);
    const { rows: s } = await owner.query(
      'SELECT user_id, device_name, client_app, revoked_at, expires_at > now() AS live FROM sessions WHERE id = $1',
      [sessionId],
    );
    expect(s).toEqual([
      { user_id: ONE, device_name: 'Pixel', client_app: null, revoked_at: null, live: true },
    ]);
    const { rows: a } = await owner.query(
      `SELECT actor_user_id, module, category, target_type, target_id, school_id, metadata
       FROM audit_logs WHERE action = 'auth.login_succeeded'`,
    );
    expect(a).toEqual([
      {
        actor_user_id: ONE,
        module: 'auth',
        category: 'general',
        target_type: 'session',
        target_id: sessionId,
        school_id: null,
        metadata: {},
      },
    ]);

    // The refresh token it issued still rotates, and the access token is accepted.
    const me = await request(app.getHttpServer())
      .get('/v1/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(me.status).toBe(200);
    const rotated = await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({ refreshToken: res.body.refreshToken });
    expect(rotated.status).toBe(200);
  });

  it('writes nothing on a wrong password', async () => {
    const before = await owner.query('SELECT count(*)::int AS n FROM sessions');
    const res = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: 'two@example.test', password: 'not-the-password-0' });
    expect(res.status).toBe(401);
    const after = await owner.query('SELECT count(*)::int AS n FROM sessions');
    expect(after.rows[0].n).toBe(before.rows[0].n);
  });
});
