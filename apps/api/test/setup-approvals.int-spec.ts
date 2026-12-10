/**
 * Phase 2 (decided by the user 2026-12-09, docs/decisions.md "Setup changes go through approval",
 * "Vice Principals in Admin workspaces"):
 * - an Admin cannot write academic setup directly by any route, and cannot be granted it
 * - setup_change and academic_year requests apply on approval, in the decision's transaction;
 *   academic_year is decided by the Principal only; the Principal's own change applies at once
 * - every active Principal and Vice Principal of a main school is a member of its Admin
 *   workspaces: at creation, when added later, and suspended there when deactivated
 * - GET /approvals/inbox: this school's queue plus its workspaces', each read in its own context
 * Since 2026-12-09 new Admins join the main school (admin-main-school.int-spec.ts); the workspaces
 * here are opened the way the 2026-12-03 code did, because existing ones keep working.
 */
import { randomUUID } from 'node:crypto';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { ModulesContainer } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { REQUIRED_PERMISSION } from '../src/tenancy/require-permission.decorator.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0b1-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = { principal: id('a1'), vp: id('a2'), principalB: id('b1') };

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth: Record<string, string> = {};
let W1: string; // the first Admin's workspace
let admin: string; // its Admin's user id

const http = () => request(app.getHttpServer());
const as = (who: string, school: string) => {
  const url = (path: string) => `/v1/schools/${school}${path}`;
  const set = (r: request.Test) => r.set('Authorization', auth[who]!);
  return {
    get: (path: string) => set(http().get(url(path))),
    post: (path: string, body: object = {}) => set(http().post(url(path))).send(body),
    patch: (path: string, body: object) => set(http().patch(url(path))).send(body),
    put: (path: string, body: object) => set(http().put(url(path))).send(body),
    delete: (path: string) => set(http().delete(url(path))),
  };
};
const q = async <T extends object>(sql: string, params: unknown[] = []) =>
  (await owner.query<T & pg.QueryResultRow>(sql, params)).rows;
const membership = async (school: string, user: string, role: string) =>
  (
    await q<{ status: string }>(
      `SELECT status FROM school_memberships WHERE school_id = $1 AND user_id = $2 AND role = $3`,
      [school, user, role],
    )
  )[0]?.status ?? null;

/** Signs in a user the API just created (its temporary password is replaced for the test). */
async function signIn(key: string, userId: string) {
  await owner.query(`UPDATE credentials SET must_change_password = false WHERE user_id = $1`, [
    userId,
  ]);
  auth[key] = await bearer(app, userId);
}

/** Sends a request in `school` as `who`; returns its id and whether it applied at once. */
async function ask(who: string, school: string, type: string, payload: object) {
  const res = await as(who, school)
    .post('/approvals', { type, title: `${type} test`, payload })
    .expect(201);
  return { id: res.body.request.id as string, applied: res.body.applied as boolean };
}
/**
 * An Admin workspace as the 2026-12-03 code opened it (school_open_admin_workspace() in the main
 * school's context, by its Principal), with an Admin member and staff record in it.
 */
async function legacyWorkspace(adminName: string): Promise<{ school: string; admin: string }> {
  const school = randomUUID();
  const adminId = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.school_id', ${SCHOOL_A}, true)`;
    await tx.$queryRaw`SELECT school_open_admin_workspace(${school}::uuid, ${adminName},
      ${U.principal}::uuid, ARRAY[${U.principal}::uuid], ARRAY[gen_random_uuid()])`;
  });
  await q(`INSERT INTO users (id, full_name, updated_at) VALUES ($1, $2, now())`, [
    adminId,
    adminName,
  ]);
  await q(
    `INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at)
     VALUES (gen_random_uuid(), $1, $2, 'school_admin', 'active', now())`,
    [school, adminId],
  );
  await q(
    `INSERT INTO staff (id, school_id, user_id, full_name, staff_type, updated_at)
     VALUES (gen_random_uuid(), $1, $2, $3, 'admin', now())`,
    [school, adminId, adminName],
  );
  return { school, admin: adminId };
}
const setup = (who: string, payload: object) => ask(who, W1, 'setup_change', payload);
const approve = (who: string, school: string, requestId: string) =>
  as(who, school).post(`/approvals/${requestId}/approve`);

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    SELECT setval('school_code_seq', 9700, false);
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9601', now()),
      ('${SCHOOL_B}', 'School B', 'sch9602', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Sunita Mahajan', now()),
      ('${U.vp}', 'Meera Kulkarni', now()),
      ('${U.principalB}', 'Principal B', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL_A, U.principal, 'principal')},
      ${member(SCHOOL_A, U.vp, 'vice_principal')},
      ${member(SCHOOL_B, U.principalB, 'principal')};
  `);
  prisma = appPrisma(6);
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

describe('Admin workspaces get the main school’s leaders', () => {
  it('a new workspace gets every active Principal and Vice Principal', async () => {
    ({ school: W1, admin } = await legacyWorkspace('Kavita Joshi'));
    await signIn('admin', admin);
    expect(await membership(W1, U.principal, 'principal')).toBe('active');
    expect(await membership(W1, U.vp, 'vice_principal')).toBe('active');
    expect(await membership(W1, U.principalB, 'principal')).toBeNull();
  });
});

describe('an Admin cannot write academic setup directly', () => {
  /** Every served route whose guard asks for academics.manage, read from the handlers. */
  function manageRoutes(): { method: string; path: string }[] {
    const found: { method: string; path: string }[] = [];
    for (const mod of app.get(ModulesContainer).values()) {
      for (const wrapper of mod.controllers.values()) {
        const ctrl = wrapper.metatype as (new () => object) | null;
        if (!ctrl) continue;
        const base = Reflect.getMetadata(PATH_METADATA, ctrl) as string;
        for (const name of Object.getOwnPropertyNames(ctrl.prototype)) {
          const fn = (ctrl.prototype as Record<string, unknown>)[name];
          if (typeof fn !== 'function' || name === 'constructor') continue;
          if (Reflect.getMetadata(REQUIRED_PERMISSION, fn) !== 'academics.manage') continue;
          const method = RequestMethod[Reflect.getMetadata(METHOD_METADATA, fn) as number]!;
          const sub = Reflect.getMetadata(PATH_METADATA, fn) as string;
          found.push({ method, path: `/v1/${base}/${sub === '/' ? '' : sub}`.replace(/\/$/, '') });
        }
      }
    }
    return found;
  }

  it('gets 403 on every route that needs academics.manage', async () => {
    const routes = manageRoutes();
    expect(routes.length).toBeGreaterThanOrEqual(16);
    for (const r of routes) {
      const path = r.path.replace(':schoolId', W1).replace(/:[A-Za-z]+/g, id('ff'));
      const m = r.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
      const res = await http()[m](path).set('Authorization', auth.admin!).send({});
      expect(`${r.method} ${r.path} -> ${res.status}`).toBe(`${r.method} ${r.path} -> 403`);
    }
  });

  it('holds the request and syllabus-draft keys instead, never academics.manage', async () => {
    const me = await http().get('/v1/me').set('Authorization', auth.admin!).expect(200);
    const ws = (me.body.schools as { schoolId: string; permissions: string[] }[]).find(
      (s) => s.schoolId === W1,
    )!;
    expect(ws.permissions).not.toContain('academics.manage');
    expect(ws.permissions).toEqual(
      expect.arrayContaining(['academics.request_change', 'syllabus.edit']),
    );
  });

  it('cannot be granted academics.manage: API, grants trigger and the permissions CHECK refuse', async () => {
    const res = await as('principal', W1)
      .post('/permission-grants', { userId: admin, permission: 'academics.manage' })
      .expect(400);
    expect(res.body.error.code).toBe('not_grantable');
    await expect(
      owner.query(
        `INSERT INTO user_permission_grants (id, school_id, user_id, permission_id, granted_by)
         SELECT gen_random_uuid(), $1, $2, p.id, $3 FROM permissions p WHERE p.key = 'academics.manage'`,
        [W1, admin, U.principal],
      ),
    ).rejects.toThrow(/not grantable/);
    await expect(
      owner.query(`UPDATE permissions SET grantable = true WHERE key = 'academics.manage'`),
    ).rejects.toThrow(/permissions_setup_keys_not_grantable/);
  });
});

let yearId: string;
let classId: string;

describe('setup changes apply on approval', () => {
  it('academic year: Principal only; applied when approved, dates editable the same way', async () => {
    const year = {
      name: '2026–27',
      startsOn: '2026-04-01',
      endsOn: '2027-03-31',
      status: 'active',
    };
    const sent = await ask('admin', W1, 'academic_year', year);
    expect(sent.applied).toBe(false);
    const listed = await as('vp', W1).get('/approvals').expect(200);
    expect(listed.body.items.map((i: { id: string }) => i.id)).not.toContain(sent.id);
    const vp = await approve('vp', W1, sent.id).expect(403);
    expect(vp.body.error.message).toBe('Only the Principal can decide this request');
    expect(await q(`SELECT 1 FROM academic_years WHERE school_id = $1`, [W1])).toHaveLength(0);

    const done = await approve('principal', W1, sent.id).expect(200);
    yearId = done.body.appliedRef as string;
    const [row] = await q<{ name: string; created_by: string }>(
      `SELECT name, created_by FROM academic_years WHERE id = $1`,
      [yearId],
    );
    expect(row).toEqual({ name: '2026–27', created_by: admin });

    const edit = await ask('admin', W1, 'academic_year', { ...year, yearId, endsOn: '2027-04-30' });
    await approve('principal', W1, edit.id).expect(200);
    const [after] = await q<{ ends_on: Date }>(
      `SELECT to_char(ends_on, 'YYYY-MM-DD') AS ends_on FROM academic_years WHERE id = $1`,
      [yearId],
    );
    expect(after!.ends_on).toBe('2027-04-30');
  });

  it('classes with sections: nothing changes until the Vice Principal approves', async () => {
    const sent = await setup('admin', {
      change: 'classes.bulk',
      academicYearId: yearId,
      classes: [{ name: 'Class 8', grade: 8 }],
      sectionNames: ['A', 'B'],
      cls: 'Class 8 · A, B',
    });
    expect(await q(`SELECT 1 FROM classes WHERE school_id = $1`, [W1])).toHaveLength(0);
    await approve('vp', W1, sent.id).expect(200);
    const sections = await as('admin', W1).get(`/sections?academicYearId=${yearId}`).expect(200);
    expect(sections.body.items.map((s: { name: string }) => s.name)).toEqual(['A', 'B']);
    classId = sections.body.items[0].classId as string;
    const audit = await q<{ actor_user_id: string }>(
      `SELECT actor_user_id FROM audit_logs WHERE school_id = $1 AND action = 'academics.class_created'`,
      [W1],
    );
    expect(audit).toEqual([{ actor_user_id: admin }]);
  });

  it('applies every other setup change through the same path', async () => {
    const run = async (payload: object) => {
      const sent = await setup('admin', payload);
      return (await approve('vp', W1, sent.id).expect(200)).body.appliedRef as string;
    };
    const sectionC = await run({
      change: 'section.create',
      academicYearId: yearId,
      classId,
      name: 'C',
    });
    await run({ change: 'section.update', sectionId: sectionC, name: 'D' });
    await run({ change: 'section.delete', sectionId: sectionC });
    expect(await q(`SELECT name, status FROM sections WHERE id = $1`, [sectionC])).toEqual([
      { name: 'D', status: 'inactive' },
    ]);

    await run({
      change: 'class.update',
      classId,
      name: 'Class VIII',
      academicYearId: yearId,
      sectionNames: ['A', 'E'],
    });
    const secs = await q<{ name: string; status: string }>(
      `SELECT name, status FROM sections WHERE class_id = $1 AND name IN ('A','B','E') ORDER BY name`,
      [classId],
    );
    expect(secs).toEqual([
      { name: 'A', status: 'active' },
      { name: 'B', status: 'inactive' },
      { name: 'E', status: 'active' },
    ]);

    await run({
      change: 'class.subjects',
      classId,
      subjectNames: ['Mathematics', 'Physical education'],
    });
    const subjects = await as('admin', W1).get(`/classes/${classId}/subjects`).expect(200);
    expect(subjects.body.items.map((s: { code: string }) => s.code)).toEqual([
      'MATHEMATICS',
      'PHYSICALEDUC',
    ]);
    const art = await run({ change: 'subject.create', name: 'Art', code: 'ART' });
    await run({ change: 'subject.update', subjectId: art, name: 'Fine Art' });

    await run({
      change: 'timings',
      academicYearId: yearId,
      workingDays: [1, 2, 3, 4, 5, 6],
      dayStart: '08:00',
      dayEnd: '14:00',
      periodMinutes: 45,
      periodCount: 7,
    });
    await as('admin', W1).get(`/academic-years/${yearId}/timings`).expect(200);

    const marathi = await run({ change: 'medium.add', languageCode: 'marathi' });
    const urdu = await run({ change: 'medium.add', languageCode: 'urdu' });
    await run({ change: 'medium.remove', mediumId: urdu });
    await run({ change: 'profile', board: 'cbse', minorityStatus: 'none' });
    expect((await as('admin', W1).get('/profile').expect(200)).body.board).toBe('cbse');

    // Syllabus drafts stay direct for the Admin; publishing goes through approval.
    const math = subjects.body.items[0].id as string;
    const draft = await as('admin', W1)
      .post('/syllabi', {
        academicYearId: yearId,
        classId,
        subjectId: math,
        schoolMediumId: marathi,
      })
      .expect(201);
    await as('admin', W1)
      .post(`/syllabi/${draft.body.id}/chapters`, { title: 'Numbers' })
      .expect(201);
    await as('admin', W1).post(`/syllabi/${draft.body.id}/publish`).expect(403);
    await run({ change: 'syllabus.publish', syllabusId: draft.body.id });
    expect((await as('admin', W1).get(`/syllabi/${draft.body.id}`).expect(200)).body.status).toBe(
      'published',
    );
    await run({ change: 'syllabus.unpublish', syllabusId: draft.body.id });

    await run({ change: 'class.delete', classId });
    expect(await q(`SELECT status FROM classes WHERE id = $1`, [classId])).toEqual([
      { status: 'inactive' },
    ]);
  }, 30_000);

  it('a change that cannot apply leaves the request pending', async () => {
    const sent = await setup('admin', { change: 'subject.create', name: 'Art again', code: 'ART' });
    const res = await approve('vp', W1, sent.id).expect(409);
    expect(res.body.error.code).toBe('conflict');
    expect(
      (
        await q<{ status: string }>(`SELECT status FROM approval_requests WHERE id = $1`, [sent.id])
      )[0]!.status,
    ).toBe('pending');
  });

  it("the Principal's own change applies at once; bad changes are refused", async () => {
    const own = await setup('principal', {
      change: 'subject.create',
      name: 'Music',
      code: 'MUSIC',
    });
    expect(own.applied).toBe(true);
    expect(
      await q(`SELECT 1 FROM subjects WHERE school_id = $1 AND code = 'MUSIC'`, [W1]),
    ).toHaveLength(1);
    const bad = await as('admin', W1)
      .post('/approvals', { type: 'setup_change', title: 'x', payload: { change: 'drop.school' } })
      .expect(400);
    expect(bad.body.error.code).toBe('validation_failed');
    await as('admin', W1)
      .post('/approvals', {
        type: 'setup_change',
        title: 'x',
        payload: { change: 'section.update', sectionId: 'not-a-uuid' },
      })
      .expect(400);
    // Requests from before (the prototype's names only) still only record a decision.
    const legacy = await setup('admin', { op: 'addClass', cls: 'Class 9' });
    await approve('vp', W1, legacy.id).expect(200);
  });
});

describe('combined inbox', () => {
  let item: string;

  it('the Principal sees the main school and its workspaces; decisions go to the item’s school', async () => {
    item = (await ask('admin', W1, 'holiday', { name: 'Diwali', from: '2027-11-09' })).id;
    const inbox = await as('principal', SCHOOL_A)
      .get('/approvals/inbox?status=pending')
      .expect(200);
    const found = (inbox.body.items as { id: string; school: object }[]).find((i) => i.id === item);
    expect(found?.school).toEqual({ id: W1, name: expect.any(String), workspace: true });
    // The main school's path does not know the workspace's request.
    await approve('principal', SCHOOL_A, item).expect(404);
  });

  it('another school sees nothing of it; an Admin has no inbox', async () => {
    const other = await as('principalB', SCHOOL_B).get('/approvals/inbox').expect(200);
    expect(other.body.items).toEqual([]);
    await as('principalB', W1).get('/approvals/inbox').expect(404);
    await as('admin', W1).get('/approvals/inbox').expect(403);
  });

  it('on a workspace id it lists that workspace only', async () => {
    await ask('principal', SCHOOL_A, 'holiday', { name: 'Main only', from: '2027-11-01' });
    const ws = await as('principal', W1).get('/approvals/inbox').expect(200);
    const schools = new Set(
      (ws.body.items as { school: { id: string } }[]).map((i) => i.school.id),
    );
    expect([...schools]).toEqual([W1]);
  });

  it('a Vice Principal sees workspace items only while a member there', async () => {
    const ids = async () =>
      (
        (await as('vp', SCHOOL_A).get('/approvals/inbox').expect(200)).body.items as {
          id: string;
        }[]
      ).map((i) => i.id);
    expect(await ids()).toContain(item);
    await owner.query(
      `UPDATE school_memberships SET status = 'suspended' WHERE school_id = $1 AND user_id = $2`,
      [W1, U.vp],
    );
    expect(await ids()).not.toContain(item);
    await as('vp', W1).get('/approvals').expect(404);
    // Re-activating the main-school membership mirrors into the workspace again.
    await owner.query(
      `UPDATE school_memberships SET status = 'suspended' WHERE school_id = $1 AND user_id = $2`,
      [SCHOOL_A, U.vp],
    );
    await owner.query(
      `UPDATE school_memberships SET status = 'active' WHERE school_id = $1 AND user_id = $2`,
      [SCHOOL_A, U.vp],
    );
    expect(await membership(W1, U.vp, 'vice_principal')).toBe('active');
    expect(await ids()).toContain(item);
    await approve('vp', W1, item).expect(200);
  });
});

describe('leader memberships stay in step', () => {
  let vp2: string;
  let vp2Staff: string;

  it('a Vice Principal added later joins every workspace; deactivated, loses it at once', async () => {
    const res = await as('principal', SCHOOL_A)
      .post('/staff', { fullName: 'Second VP', staffType: 'vice_principal' })
      .expect(201);
    vp2Staff = res.body.staff.id as string;
    vp2 = (await q<{ user_id: string }>(`SELECT user_id FROM staff WHERE id = $1`, [vp2Staff]))[0]!
      .user_id;
    await signIn('vp2', vp2);
    expect(await membership(W1, vp2, 'vice_principal')).toBe('active');
    const pending = (await ask('admin', W1, 'holiday', { name: 'Holi', from: '2027-03-22' })).id;
    const inbox = await as('vp2', SCHOOL_A).get('/approvals/inbox').expect(200);
    expect(inbox.body.items.map((i: { id: string }) => i.id)).toContain(pending);

    await as('principal', SCHOOL_A).patch(`/staff/${vp2Staff}`, { status: 'inactive' }).expect(200);
    expect(await membership(W1, vp2, 'vice_principal')).toBe('suspended');
    await as('vp2', SCHOOL_A).get('/approvals/inbox').expect(404);
    await as('vp2', W1).get('/approvals').expect(404);
    await approve('vp2', W1, pending).expect(404);
  });

  it('a later workspace gets the active leaders only', async () => {
    const W2 = (await legacyWorkspace('Second Admin')).school;
    expect(await membership(W2, U.vp, 'vice_principal')).toBe('active');
    expect(await membership(W2, vp2, 'vice_principal')).toBeNull();
    // A Principal added to the main school (here directly) joins both workspaces; staff do not.
    await owner.query(`
      INSERT INTO users (id, full_name, updated_at) VALUES ('${id('a9')}', 'New Principal', now());
      INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
        (gen_random_uuid(), '${SCHOOL_A}', '${id('a9')}', 'principal', 'active', now()),
        (gen_random_uuid(), '${SCHOOL_A}', '${id('a9')}', 'teacher', 'active', now());
    `);
    expect(await membership(W1, id('a9'), 'principal')).toBe('active');
    expect(await membership(W2, id('a9'), 'principal')).toBe('active');
    expect(await membership(W1, id('a9'), 'teacher')).toBeNull();
    // Nothing is mirrored into another main school.
    expect(await membership(SCHOOL_B, id('a9'), 'principal')).toBeNull();
  });
});
