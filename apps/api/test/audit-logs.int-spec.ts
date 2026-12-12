/**
 * GET /v1/schools/:schoolId/audit-logs (audit.read: Principal and Admin). Read-only: the school's own
 * audit entries, newest first, by module, cursor pages; never another school's rows, the IP or the
 * session.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { uuidv7 } from '../src/common/uuid.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0b1-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  admin: id('a2'),
  teacher: id('a3'),
  vp: id('a4'),
  student: id('a5'),
  principalB: id('b1'),
};

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth: Record<string, string> = {};
const list = (schoolId: string, userId: string, query = '') =>
  request(app.getHttpServer())
    .get(`/v1/schools/${schoolId}/audit-logs${query}`)
    .set('Authorization', auth[userId]!);

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9301', now()),
      ('${SCHOOL_B}', 'School B', 'sch9302', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Priya Principal', now()), ('${U.admin}', 'Anil Admin', now()),
      ('${U.teacher}', 'Tara Teacher', now()), ('${U.vp}', 'Vikram VP', now()),
      ('${U.student}', 'Sam Student', now()), ('${U.principalB}', 'Bela Principal', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${U.principal}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.admin}', 'school_admin', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.teacher}', 'teacher', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.vp}', 'vice_principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.student}', 'student', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_B}', '${U.principalB}', 'principal', 'active', now());
  `);
  // Three student-record changes and one notice in school A (ids in creation order), one in B.
  const rows: [string, string, string, string, string][] = [
    [SCHOOL_A, U.admin, 'students.updated', 'students', '{"status":"active"}'],
    [SCHOOL_A, U.admin, 'students.updated', 'students', '{"status":"inactive"}'],
    [SCHOOL_A, U.principal, 'notices.published', 'notices', '{}'],
    [SCHOOL_A, U.admin, 'students.enrolled', 'students', '{"sectionId":"x"}'],
    [SCHOOL_B, U.principalB, 'students.updated', 'students', '{"status":"active"}'],
  ];
  for (const [school, actor, action, module, value] of rows) {
    await owner.query(
      `INSERT INTO audit_logs (id, school_id, actor_user_id, actor_role, action, module, new_value, ip, session_id)
       VALUES ($1, $2, $3, 'school_admin', $4, $5::audit_module, $6::jsonb, '203.0.113.9', $7)`,
      [uuidv7(), school, actor, action, module, value, uuidv7()],
    );
  }
  prisma = appPrisma(2);
  app = await createTestApp(prisma);
  for (const u of Object.values(U)) auth[u] = await bearer(app, u);
});

afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  if (owner) {
    await truncateTenantData(owner);
    await owner.end();
  }
});

describe('GET /audit-logs', () => {
  it("lists only the school's own entries, newest first, with the actor's name", async () => {
    const res = await list(SCHOOL_A, U.principal);
    expect(res.status).toBe(200);
    expect(res.body.items.map((i: { action: string }) => i.action)).toEqual([
      'students.enrolled',
      'notices.published',
      'students.updated',
      'students.updated',
    ]);
    expect(res.body.items[0]).toMatchObject({
      module: 'students',
      actorName: 'Anil Admin',
      newValue: { sectionId: 'x' },
    });
    expect(res.body.nextCursor).toBeNull();
    // Never the IP or the session.
    expect(JSON.stringify(res.body)).not.toMatch(/203\.0\.113\.9|sessionId|"ip"/);
  });

  it('filters by module and pages with the cursor', async () => {
    const first = await list(SCHOOL_A, U.admin, '?module=students&limit=2');
    expect(first.status).toBe(200);
    expect(first.body.items).toHaveLength(2);
    expect(first.body.nextCursor).toBe(first.body.items[1].id);
    const second = await list(
      SCHOOL_A,
      U.admin,
      `?module=students&limit=2&cursor=${first.body.nextCursor}`,
    );
    expect(second.body.items).toHaveLength(1);
    expect(second.body.items[0].newValue).toEqual({ status: 'active' });
    expect(second.body.nextCursor).toBeNull();
  });

  it('is for the Principal and the Admin only (403 for other roles)', async () => {
    for (const u of [U.teacher, U.vp, U.student]) {
      expect((await list(SCHOOL_A, u)).status).toBe(403);
    }
  });

  it('refuses another school (404) and bad input (400)', async () => {
    expect((await list(SCHOOL_B, U.principal)).status).toBe(404);
    expect((await list(SCHOOL_A, U.principal, '?module=fees')).status).toBe(400);
    expect((await list(SCHOOL_A, U.principal, '?limit=500')).status).toBe(400);
    expect((await list(SCHOOL_A, U.principal, '?cursor=abc')).status).toBe(400);
  });
});
