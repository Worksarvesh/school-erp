/** The demo seed is idempotent and produces accounts that can actually sign in. */
import { PrismaPg } from '@prisma/adapter-pg';
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { DEMO_APPLICANT, DEMO_SCHOOLS, DEMO_USERS, seedDemoData } from '../src/seed/demo-data.js';
import { DEMO_REQUESTERS, seedDemoApprovals } from '../src/seed/demo-approvals.js';
import { seedDemoSchool } from '../src/seed/demo-school.js';
import { createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const PASSWORD = 'seed-test-password-1';

let owner: pg.Client;
let ownerPrisma: PrismaClient;
let prisma: PrismaClient;
let app: NestExpressApplication;

const counts = async () =>
  (
    await owner.query<{
      schools: number;
      users: number;
      credentials: number;
      memberships: number;
      platformStaff: number;
      requests: number;
    }>(
      `SELECT (SELECT count(*)::int FROM schools) AS schools,
              (SELECT count(*)::int FROM users) AS users,
              (SELECT count(*)::int FROM credentials) AS credentials,
              (SELECT count(*)::int FROM school_memberships) AS memberships,
              (SELECT count(*)::int FROM platform_staff) AS "platformStaff",
              (SELECT count(*)::int FROM school_verification_requests) AS requests`,
    )
  ).rows[0];

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  ownerPrisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') }),
  });
  prisma = appPrisma(2);
  app = await createTestApp(prisma);
});

afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await ownerPrisma?.$disconnect();
  if (owner) {
    await truncateTenantData(owner);
    await owner.end();
  }
});

describe('seedDemoData', () => {
  it('can run twice without duplicating anything', async () => {
    await seedDemoData(ownerPrisma, PASSWORD);
    const first = await counts();
    await seedDemoData(ownerPrisma, PASSWORD);
    expect(await counts()).toEqual(first);
    expect(first).toEqual({
      schools: DEMO_SCHOOLS.length,
      users: DEMO_USERS.length + 1, // + the OTP-only applicant
      credentials: DEMO_USERS.length,
      memberships: DEMO_USERS.flatMap((u) => u.roles).length,
      platformStaff: DEMO_USERS.filter((u) => u.platformRole).length,
      requests: 1,
    });
  });

  it('lets the demo principal sign in with the fixed OTP', async () => {
    const principal = DEMO_USERS.find((u) => u.email.startsWith('principal.sunrise'))!;
    await request(app.getHttpServer())
      .post('/v1/auth/otp/request')
      .send({ phone: principal.phone })
      .expect(202);
    const res = await request(app.getHttpServer())
      .post('/v1/auth/otp/verify')
      .send({ phone: principal.phone, code: '999999' })
      .expect(200);
    expect(res.body).toMatchObject({ isNewUser: false, user: { id: principal.id } });
    // OTP principals have no temporary password: the first-sign-in password block never applies.
    await request(app.getHttpServer())
      .get(`/v1/schools/${DEMO_SCHOOLS[0].id}`)
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
  });

  it("puts the applicant's request in the demo verifier's queue", async () => {
    const verifier = DEMO_USERS.find((u) => u.platformRole === 'verifier')!;
    const login = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: verifier.email, password: PASSWORD })
      .expect(200);
    const queue = await request(app.getHttpServer())
      .get('/v1/platform/school-verification-requests')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(queue.body.items).toEqual([
      expect.objectContaining({
        id: DEMO_APPLICANT.requestId,
        proposedName: DEMO_APPLICANT.proposedName,
      }),
    ]);
  });

  it('creates users who can sign in and see their schools', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: 'principal.sunrise@demo.school-erp.test', password: PASSWORD })
      .expect(200);
    const me = await request(app.getHttpServer())
      .get('/v1/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
    expect(me.body.schools).toEqual([
      expect.objectContaining({ code: 'sch0001', roles: ['principal'] }),
    ]);
  });

  it('refuses a password that breaks the policy', async () => {
    await expect(seedDemoData(ownerPrisma, 'short')).rejects.toThrow(/10-128/);
  });

  describe('demo school (Sunrise setup, no people)', () => {
    const schoolCounts = async () =>
      (
        await owner.query(
          `SELECT (SELECT count(*)::int FROM staff) AS staff,
                  (SELECT count(*)::int FROM students) AS students,
                  (SELECT count(*)::int FROM sections) AS sections,
                  (SELECT count(*)::int FROM school_memberships
                    WHERE role NOT IN ('principal')) AS "otherMembers"`,
        )
      ).rows[0];

    it('can run twice without duplicating anything, and adds no staff or students', async () => {
      await seedDemoSchool(ownerPrisma);
      const first = await schoolCounts();
      await seedDemoSchool(ownerPrisma);
      expect(await schoolCounts()).toEqual(first);
      expect(first).toEqual({
        staff: 0,
        students: 0,
        sections: 23, // classes 1-7 x 2 + classes 8-10 x 3
        otherMembers: 0,
      });
    }, 60_000);
  });
  describe('demo approvals (Sunrise)', () => {
    it('can run twice without duplicating anything; the VP sees the pending queue', async () => {
      await seedDemoApprovals(ownerPrisma, PASSWORD);
      const n = async () =>
        (
          await owner.query(
            `SELECT status, count(*)::int AS n FROM approval_requests GROUP BY status ORDER BY status`,
          )
        ).rows;
      const first = await n();
      await seedDemoApprovals(ownerPrisma, PASSWORD);
      expect(await n()).toEqual(first);
      expect(first).toEqual([
        { status: 'pending', n: 3 },
        { status: 'approved', n: 1 },
        { status: 'rejected', n: 1 },
      ]);
      const vp = DEMO_REQUESTERS.find((u) => u.role === 'vice_principal')!;
      const login = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ identifier: vp.email, password: PASSWORD })
        .expect(200);
      const queue = await request(app.getHttpServer())
        .get(`/v1/schools/${DEMO_SCHOOLS[0].id}/approvals?status=pending`)
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(200);
      // The teacher's two pending requests; the VP's own holiday request waits for the Principal.
      expect(queue.body.items).toHaveLength(2);
    }, 60_000);
  });
});
