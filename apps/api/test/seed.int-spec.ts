/** The demo seed is idempotent and produces accounts that can actually sign in. */
import { PrismaPg } from '@prisma/adapter-pg';
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { DEMO_APPLICANT, DEMO_SCHOOLS, DEMO_USERS, seedDemoData } from '../src/seed/demo-data.js';
import { DEMO_STAFF, DEMO_STUDENTS, seedDemoSchool } from '../src/seed/demo-school.js';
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

  describe('demo school (Sunrise setup, staff and students)', () => {
    const schoolCounts = async () =>
      (
        await owner.query(
          `SELECT (SELECT count(*)::int FROM staff) AS staff,
                  (SELECT count(*)::int FROM students) AS students,
                  (SELECT count(*)::int FROM student_enrollments) AS enrollments,
                  (SELECT count(*)::int FROM sections) AS sections`,
        )
      ).rows[0];

    it('can run twice without duplicating anything', async () => {
      await seedDemoSchool(ownerPrisma, PASSWORD);
      const first = await schoolCounts();
      await seedDemoSchool(ownerPrisma, PASSWORD);
      expect(await schoolCounts()).toEqual(first);
      expect(first).toEqual({
        staff: DEMO_STAFF.length,
        students: DEMO_STUDENTS.length,
        enrollments: DEMO_STUDENTS.length,
        sections: 23, // classes 1-7 x 2 + classes 8-10 x 3
      });
    }, 60_000);

    it('lets each role sign in with its username', async () => {
      for (const [username, permission] of [
        ['SCH0001A0001', 'students.manage'],
        ['SCH0001VP0001', 'staff.read'],
        ['SCH0001TS0001', 'students.read'],
        ['SCH0001NTS0001', 'academics.read'],
        ['SCH0001S0001', 'school.read'],
      ] as const) {
        const res = await request(app.getHttpServer())
          .post('/v1/auth/login')
          .send({ identifier: username, password: PASSWORD })
          .expect(200);
        expect(res.body.mustChangePassword).toBe(false);
        const me = await request(app.getHttpServer())
          .get('/v1/me')
          .set('Authorization', `Bearer ${res.body.accessToken}`)
          .expect(200);
        expect(me.body.username).toBe(username);
        expect(me.body.schools[0].permissions).toContain(permission);
      }
    });

    it('continues numbering after the seeded accounts', async () => {
      const { rows } = await owner.query(
        `SELECT kind::text, next_value FROM username_sequences ORDER BY kind`,
      );
      expect(rows).toEqual(
        expect.arrayContaining([
          { kind: 's', next_value: DEMO_STUDENTS.length + 1 },
          { kind: 'ts', next_value: 7 },
        ]),
      );
    });
  });
});
