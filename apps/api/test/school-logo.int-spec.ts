/**
 * School logo: PUT /v1/schools/:schoolId/logo (school.logo.manage: Principal and Admin) and
 * GET /v1/schools/:schoolId/logo (school.read: every member, staff and students). Local-disk storage.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0a3-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  admin: id('a2'),
  teacher: id('a3'),
  student: id('a4'),
  vp: id('a5'),
  principalB: id('b1'),
};

const PNG = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(64, 1)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 2)]);
const WEBP = Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'), Buffer.alloc(64, 3)]);

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth: Record<string, string> = {};

const put = (schoolId: string, userId: string, body: Buffer, type: string) =>
  request(app.getHttpServer())
    .put(`/v1/schools/${schoolId}/logo`)
    .set('Authorization', auth[userId]!)
    .set('Content-Type', type)
    .send(body);
const getLogo = (schoolId: string, userId: string) =>
  request(app.getHttpServer())
    .get(`/v1/schools/${schoolId}/logo`)
    .set('Authorization', auth[userId]!)
    .buffer(true)
    .parse((res, done) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const users = Object.values(U)
    .map((u) => `('${u}', 'User ${u.slice(-2)}', now())`)
    .join(',');
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9001', now()),
      ('${SCHOOL_B}', 'School B', 'sch9002', now());
    INSERT INTO users (id, full_name, updated_at) VALUES ${users};
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${U.principal}', 'principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.admin}', 'school_admin', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.teacher}', 'teacher', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.student}', 'student', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${U.vp}', 'vice_principal', 'active', now()),
      (gen_random_uuid(), '${SCHOOL_B}', '${U.principalB}', 'principal', 'active', now());
  `);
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

describe('school logo', () => {
  it('has no logo at first: 204 and logoUrl null', async () => {
    await getLogo(SCHOOL_A, U.teacher).expect(204);
    const school = await request(app.getHttpServer())
      .get(`/v1/schools/${SCHOOL_A}`)
      .set('Authorization', auth[U.teacher]!)
      .expect(200);
    expect(school.body.logoUrl).toBeNull();
  });

  it('the Principal uploads a PNG; every member of the school reads it; it is audited', async () => {
    const res = await put(SCHOOL_A, U.principal, PNG, 'image/png').expect(200);
    expect(res.body.logoUrl).toMatch(new RegExp(`^/v1/schools/${SCHOOL_A}/logo\\?v=`));
    for (const u of [U.principal, U.admin, U.teacher, U.student, U.vp]) {
      const got = await getLogo(SCHOOL_A, u).expect(200);
      expect(got.headers['content-type']).toBe('image/png');
      expect(Buffer.compare(got.body as Buffer, PNG)).toBe(0);
    }
    const school = await request(app.getHttpServer())
      .get(`/v1/schools/${SCHOOL_A}`)
      .set('Authorization', auth[U.student]!)
      .expect(200);
    expect(school.body.logoUrl).toBe(res.body.logoUrl);
    const audit = await owner.query(
      `SELECT actor_user_id, new_value FROM audit_logs WHERE action = 'school.logo_updated'`,
    );
    expect(audit.rows).toEqual([
      { actor_user_id: U.principal, new_value: { contentType: 'image/png', bytes: PNG.length } },
    ]);
  });

  it('the Admin replaces it with a JPEG, then a WEBP', async () => {
    await put(SCHOOL_A, U.admin, JPEG, 'image/jpeg').expect(200);
    expect((await getLogo(SCHOOL_A, U.teacher).expect(200)).headers['content-type']).toBe(
      'image/jpeg',
    );
    await put(SCHOOL_A, U.admin, WEBP, 'image/webp').expect(200);
    const got = await getLogo(SCHOOL_A, U.student).expect(200);
    expect(got.headers['content-type']).toBe('image/webp');
    expect(Buffer.compare(got.body as Buffer, WEBP)).toBe(0);
  });

  it('teachers, students and the Vice Principal may not upload (403)', async () => {
    for (const u of [U.teacher, U.student, U.vp]) {
      await put(SCHOOL_A, u, PNG, 'image/png').expect(403);
    }
  });

  it('another school can neither read nor replace it (404)', async () => {
    await getLogo(SCHOOL_A, U.principalB).expect(404);
    await put(SCHOOL_A, U.principalB, PNG, 'image/png').expect(404);
    await getLogo(SCHOOL_B, U.principalB).expect(204);
  });

  it('refuses other types, wrong magic bytes and files over 512 KB', async () => {
    const refuse = async (body: Buffer, type: string, status: number, code: string) => {
      const res = await put(SCHOOL_A, U.principal, body, type).expect(status);
      expect(res.body.error.code).toBe(code);
    };
    await refuse(Buffer.from('GIF89a........'), 'image/gif', 415, 'logo_type_not_allowed');
    await refuse(
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      'image/svg+xml',
      415,
      'logo_type_not_allowed',
    );
    await refuse(Buffer.from('not an image at all'), 'image/png', 415, 'logo_type_not_allowed');
    await refuse(JPEG, 'image/png', 415, 'logo_type_not_allowed'); // declared type is not the real one
    const big = Buffer.concat([PNG, Buffer.alloc(512 * 1024)]);
    await refuse(big, 'image/png', 413, 'logo_too_large');
    // the last good logo is still served
    expect((await getLogo(SCHOOL_A, U.teacher).expect(200)).headers['content-type']).toBe(
      'image/webp',
    );
  });
});
