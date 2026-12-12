/**
 * Account deletion (docs/play-store/AUDIT.md finding 8): in-app request, public web form (no
 * account lookup, rate limited) and the Super Admin's erasure on the platform path.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0b2-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL = id('a');
const U = {
  principal: id('a1'),
  student: id('a2'),
  verifier: id('c1'),
  superAdmin: id('c2'),
};
const PHONE = '+919800000071';

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth: Record<string, string> = {};
const http = () => request(app.getHttpServer());

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES ('${SCHOOL}', 'School A', 'sch9401', now());
    INSERT INTO users (id, full_name, phone, email, updated_at) VALUES
      ('${U.principal}', 'Priya Principal', '${PHONE}', 'priya@example.com', now());
    INSERT INTO users (id, full_name, username, updated_at) VALUES
      ('${U.student}', 'Sam Student', 'sch9401s0001', now()),
      ('${U.verifier}', 'Vera Verifier', NULL, now()),
      ('${U.superAdmin}', 'Sunil Super', NULL, now());
    INSERT INTO platform_staff (user_id, role, updated_at) VALUES
      ('${U.verifier}', 'verifier', now()), ('${U.superAdmin}', 'super_admin', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL}', '${U.principal}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL}', '${U.student}', 'student', 'active', now());
    INSERT INTO credentials (user_id, password_hash, password_changed_at, updated_at) VALUES
      ('${U.principal}', '$argon2id$x', now(), now()), ('${U.student}', '$argon2id$x', now(), now());
    INSERT INTO otp_challenges (id, purpose, phone, code_hash, expires_at) VALUES
      (gen_random_uuid(), 'principal_login', '${PHONE}', 'h', now() + interval '5 minutes'),
      (gen_random_uuid(), 'principal_login', '+919800000072', 'h', now() + interval '5 minutes');
  `);
  prisma = appPrisma(2);
  app = await createTestApp(prisma);
  for (const userId of Object.values(U)) {
    auth[userId] = await bearer(app, userId);
  }
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('POST /v1/me/deletion-request', () => {
  it('stores one open request per account and audits it', async () => {
    const first = await http()
      .post('/v1/me/deletion-request')
      .set('Authorization', auth[U.principal]!)
      .send({ note: 'Please delete' })
      .expect(200);
    expect(first.body).toMatchObject({ status: 'pending' });
    const again = await http()
      .post('/v1/me/deletion-request')
      .set('Authorization', auth[U.principal]!)
      .send({})
      .expect(200);
    expect(again.body.id).toBe(first.body.id);
    const { rows } = await owner.query(
      `SELECT count(*)::int AS n FROM audit_logs WHERE action = 'account.deletion_requested' AND actor_user_id = $1`,
      [U.principal],
    );
    expect(rows[0].n).toBe(1);
  });

  it('refuses a signed-out caller', async () => {
    await http().post('/v1/me/deletion-request').send({}).expect(401);
  });
});

describe('POST /v1/account-deletion-requests (public)', () => {
  it('answers the same for a known and an unknown contact, and stores both', async () => {
    const known = await http()
      .post('/v1/account-deletion-requests')
      .send({ contact: 'sch9401s0001', note: 'my child' })
      .expect(202);
    const unknown = await http()
      .post('/v1/account-deletion-requests')
      .send({ contact: 'nobody@example.com' })
      .expect(202);
    expect(known.body).toEqual({ received: true });
    expect(unknown.body).toEqual(known.body);
    const { rows } = await owner.query(
      `SELECT contact FROM account_deletion_requests WHERE source = 'web' ORDER BY id`,
    );
    expect(rows.map((r) => r.contact)).toEqual(['sch9401s0001', 'nobody@example.com']);
  });

  it('validates the contact', async () => {
    await http().post('/v1/account-deletion-requests').send({ contact: 'x' }).expect(400);
  });

  it('is rate limited per address', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 3; i++) {
      statuses.push(
        (
          await http()
            .post('/v1/account-deletion-requests')
            .send({ contact: `c${i}@example.com` })
        ).status,
      );
    }
    expect(statuses).toContain(429);
  });

  it('the app role cannot read web requests without a platform context', async () => {
    const rows = await prisma.$queryRawUnsafe<{ n: number }[]>(
      'SELECT count(*)::int AS n FROM account_deletion_requests',
    );
    expect(rows[0]?.n).toBe(0);
  });
});

describe('Super Admin queue and erasure', () => {
  const queue = (userId: string) =>
    http().get('/v1/platform/account-deletion-requests').set('Authorization', auth[userId]!);

  it('is Super Admin only', async () => {
    await queue(U.verifier).expect(403);
    await queue(U.principal).expect(403);
  });

  it('erases the account of an in-app request', async () => {
    const { body } = await queue(U.superAdmin).expect(200);
    const own = body.items.find((r: { userId: string | null }) => r.userId === U.principal);
    expect(own).toMatchObject({ source: 'app', note: 'Please delete' });

    await http()
      .post(`/v1/platform/account-deletion-requests/${own.id}/complete`)
      .set('Authorization', auth[U.superAdmin]!)
      .send({})
      .expect(200, { id: own.id, status: 'completed' });

    const user = await owner.query(
      'SELECT full_name, phone, email, username, status FROM users WHERE id = $1',
      [U.principal],
    );
    expect(user.rows[0]).toEqual({
      full_name: 'Deleted user',
      phone: null,
      email: null,
      username: null,
      status: 'disabled',
    });
    const left = await owner.query(
      `SELECT (SELECT count(*)::int FROM credentials WHERE user_id = $1) AS creds,
              (SELECT count(*)::int FROM sessions WHERE user_id = $1 AND revoked_at IS NULL) AS live,
              (SELECT count(*)::int FROM sessions WHERE user_id = $1 AND device_name IS NOT NULL) AS named,
              (SELECT count(*)::int FROM otp_challenges WHERE phone = $2) AS otp,
              (SELECT count(*)::int FROM otp_challenges) AS otp_all,
              (SELECT note FROM account_deletion_requests WHERE id = $3) AS note`,
      [U.principal, PHONE, own.id],
    );
    expect(left.rows[0]).toEqual({ creds: 0, live: 0, named: 0, otp: 0, otp_all: 1, note: null });
    await http().get('/v1/me').set('Authorization', auth[U.principal]!).expect(401);
    const audit = await owner.query(
      `SELECT count(*)::int AS n FROM audit_logs WHERE action = 'account.erased' AND target_id = $1`,
      [U.principal],
    );
    expect(audit.rows[0].n).toBe(1);

    await http()
      .post(`/v1/platform/account-deletion-requests/${own.id}/complete`)
      .set('Authorization', auth[U.superAdmin]!)
      .send({})
      .expect(409);
  });

  it('erases the account matched to a web request, or closes it when none matches', async () => {
    const { body } = await queue(U.superAdmin).expect(200);
    const byContact = (c: string) =>
      body.items.find((r: { contact: string }) => r.contact === c).id as string;

    await http()
      .post(`/v1/platform/account-deletion-requests/${byContact('sch9401s0001')}/complete`)
      .set('Authorization', auth[U.superAdmin]!)
      .send({ userId: U.superAdmin })
      .expect(400); // platform staff are never erased here
    await http()
      .post(`/v1/platform/account-deletion-requests/${byContact('sch9401s0001')}/complete`)
      .set('Authorization', auth[U.superAdmin]!)
      .send({ userId: U.student })
      .expect(200, { id: byContact('sch9401s0001'), status: 'completed' });
    const student = await owner.query('SELECT username, status FROM users WHERE id = $1', [
      U.student,
    ]);
    expect(student.rows[0]).toEqual({ username: null, status: 'disabled' });

    await http()
      .post(`/v1/platform/account-deletion-requests/${byContact('nobody@example.com')}/complete`)
      .set('Authorization', auth[U.superAdmin]!)
      .send({})
      .expect(200, { id: byContact('nobody@example.com'), status: 'closed' });
    const closed = await owner.query(
      `SELECT contact FROM account_deletion_requests WHERE status <> 'pending' AND source = 'web'`,
    );
    expect(closed.rows.every((r) => r.contact === null)).toBe(true);
  });

  it('the erase function refuses outside a Super Admin context', async () => {
    await expect(
      prisma.$queryRawUnsafe(`SELECT public.platform_erase_account('${U.student}'::uuid)`),
    ).rejects.toThrow(/Super Admin/);
  });
});
