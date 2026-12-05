/**
 * Slice 3 rest over HTTP (docs/api/3c-assignments-grants.md):
 * - teacher assignments: history rows, changes only through teacher_assignment_change approvals,
 *   one class teacher per section and per teacher, one teacher per subject in a section
 * - per-member permission grants: grantable keys only, active staff only, read live by the guard,
 *   revoke stops access at once, audited, never deleted
 * - temporary passwords stop working for sign-in after TEMP_PASSWORD_TTL_DAYS (7)
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { withSchoolContext } from '../src/database/school-context.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { TenancyService } from '../src/tenancy/tenancy.service.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c1-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  vp: id('a2'),
  admin: id('a3'),
  t1: id('a4'),
  t2: id('a5'),
  nts: id('a6'),
  principalB: id('b1'),
  adminB: id('b2'),
};
const STAFF = { t1: id('d1'), t2: id('d2'), nts: id('d3') };
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const MATH = id('c5');
const DESIGNATION = id('c6');

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth = {} as Record<keyof typeof U, string>;

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U, school = SCHOOL_A) => ({
  get: (path: string) => http().get(`/v1/schools/${school}${path}`).set('Authorization', auth[who]),
  post: (path: string, body: object = {}) =>
    http().post(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
  patch: (path: string, body: object) =>
    http().patch(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
});

const change = (payload: object) => ({
  type: 'teacher_assignment_change',
  title: 'Teacher assignment change',
  scope: 'Class 8',
  detail: 'Assignment change',
  payload,
});
const classTeacher = (staffId: string, sectionId: string, action = 'assign') =>
  change({ action, role: 'class_teacher', staffId, sectionId });
const subjectTeacher = (staffId: string, sectionId: string, action = 'assign') =>
  change({ action, role: 'subject_teacher', staffId, sectionId, subjectId: MATH });

async function request_(who: keyof typeof U, body: object): Promise<string> {
  const res = await as(who).post('/approvals', body).expect(201);
  return res.body.request.id as string;
}
const approve = (requestId: string, who: keyof typeof U = 'vp') =>
  as(who).post(`/approvals/${requestId}/approve`);
async function open(staffId: string) {
  const res = await as('t1').get(`/teacher-assignments?staffId=${staffId}`).expect(200);
  return res.body.items as { id: string; type: string; section: { id: string } }[];
}
async function classTeacherColumn(staffId: string): Promise<string | null> {
  const { rows } = await owner.query<{ s: string | null }>(
    `SELECT class_teacher_section_id AS s FROM staff WHERE id = $1`,
    [staffId],
  );
  return rows[0]!.s;
}
async function perms(who: keyof typeof U): Promise<string[]> {
  const res = await http().get('/v1/me').set('Authorization', auth[who]).expect(200);
  const school = (res.body.schools as { schoolId: string; permissions: string[] }[]).find(
    (s) => s.schoolId === SCHOOL_A,
  );
  return school?.permissions ?? [];
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9401', now()),
      ('${SCHOOL_B}', 'School B', 'sch9402', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Sunita Mahajan', now()),
      ('${U.vp}', 'Meera Kulkarni', now()),
      ('${U.admin}', 'Kavita Joshi', now()),
      ('${U.t1}', 'Rahul Deshmukh', now()),
      ('${U.t2}', 'Sneha Wankhede', now()),
      ('${U.nts}', 'Ramesh Uikey', now()),
      ('${U.principalB}', 'Principal B', now()),
      ('${U.adminB}', 'Admin B', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL_A, U.principal, 'principal')},
      ${member(SCHOOL_A, U.vp, 'vice_principal')},
      ${member(SCHOOL_A, U.admin, 'school_admin')},
      ${member(SCHOOL_A, U.t1, 'teacher')},
      ${member(SCHOOL_A, U.t2, 'teacher')},
      ${member(SCHOOL_A, U.nts, 'non_teaching_staff')},
      ${member(SCHOOL_B, U.principalB, 'principal')},
      ${member(SCHOOL_B, U.adminB, 'school_admin')};
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL_A}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL_A}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'B', now());
    INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
      ('${MATH}', '${SCHOOL_A}', 'Mathematics', 'MATH', now());
    INSERT INTO staff_designations (id, school_id, name, updated_at) VALUES
      ('${DESIGNATION}', '${SCHOOL_A}', 'Store keeper', now());
    INSERT INTO staff (id, school_id, user_id, full_name, staff_type, designation_id, updated_at) VALUES
      ('${STAFF.t1}', '${SCHOOL_A}', '${U.t1}', 'Rahul Deshmukh', 'teaching', NULL, now()),
      ('${STAFF.t2}', '${SCHOOL_A}', '${U.t2}', 'Sneha Wankhede', 'teaching', NULL, now()),
      ('${STAFF.nts}', '${SCHOOL_A}', '${U.nts}', 'Ramesh Uikey', 'non_teaching', '${DESIGNATION}', now());
  `);
  prisma = appPrisma(6);
  app = await createTestApp(prisma);
  for (const k of Object.keys(U) as (keyof typeof U)[]) {
    auth[k] = await bearer(app, U[k]);
  }
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await truncateTenantData(owner);
  await owner.end();
});

describe('teacher assignments', () => {
  it('every staff member can read them; nothing is assigned yet', async () => {
    const res = await as('nts').get('/teacher-assignments').expect(200);
    expect(res.body.items).toEqual([]);
  });

  it('an approved request makes a class teacher and keeps the staff record in step', async () => {
    const rid = await request_('admin', classTeacher(STAFF.t1, S8A));
    expect(await open(STAFF.t1)).toEqual([]);
    const res = await approve(rid).expect(200);
    expect(res.body.status).toBe('approved');

    const items = await open(STAFF.t1);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: 'class_teacher',
      current: true,
      validTo: null,
      approvalRequestId: rid,
      section: { id: S8A, name: 'A', class: { name: 'Class 8' } },
      staff: { id: STAFF.t1, fullName: 'Rahul Deshmukh' },
      subject: null,
    });
    expect(res.body.appliedRef).toBe(items[0]!.id);
    expect(await classTeacherColumn(STAFF.t1)).toBe(S8A);
    const { rows } = await owner.query(`SELECT action FROM audit_logs WHERE target_id = $1`, [
      items[0]!.id,
    ]);
    expect(rows.map((r) => r.action)).toEqual(['staff.assignment_started']);
  });

  it('a section keeps one class teacher: a clashing request cannot apply and stays pending', async () => {
    const rid = await request_('admin', classTeacher(STAFF.t2, S8A));
    const res = await approve(rid).expect(409);
    expect(res.body.error.code).toBe('section_has_class_teacher');
    const { rows } = await owner.query(`SELECT status FROM approval_requests WHERE id = $1`, [rid]);
    expect(rows[0].status).toBe('pending');
  });

  it('moving a class teacher closes the old row and opens a new one (history kept)', async () => {
    const rid = await request_('admin', classTeacher(STAFF.t1, S8B));
    await approve(rid, 'principal').expect(200);
    expect((await open(STAFF.t1)).map((a) => a.section.id)).toEqual([S8B]);
    expect(await classTeacherColumn(STAFF.t1)).toBe(S8B);

    const history = await as('t2')
      .get(`/teacher-assignments?staffId=${STAFF.t1}&includeEnded=true`)
      .expect(200);
    expect(history.body.items).toHaveLength(2);
    const ended = history.body.items.find((a: { current: boolean }) => !a.current);
    expect(ended).toMatchObject({ section: { id: S8A } });
    expect(ended.validTo).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('a Principal’s change applies at once; a subject has one teacher per section', async () => {
    const direct = await as('principal')
      .post('/approvals', subjectTeacher(STAFF.t2, S8A))
      .expect(201);
    expect(direct.body.request.status).toBe('approved');
    const items = await open(STAFF.t2);
    expect(items).toEqual([
      expect.objectContaining({
        type: 'subject_teacher',
        subject: { id: MATH, name: 'Mathematics' },
      }),
    ]);

    const rid = await request_('admin', subjectTeacher(STAFF.t1, S8A));
    expect((await approve(rid).expect(409)).body.error.code).toBe('subject_has_teacher');
    // The same teacher twice
    expect(
      (await as('principal').post('/approvals', subjectTeacher(STAFF.t2, S8A)).expect(409)).body
        .error.code,
    ).toBe('already_assigned');
  });

  it('ending an assignment closes it; ending one that is not there is 409', async () => {
    await as('principal')
      .post('/approvals', subjectTeacher(STAFF.t2, S8A, 'end'))
      .expect(201);
    expect(await open(STAFF.t2)).toEqual([]);
    const again = await as('principal')
      .post('/approvals', subjectTeacher(STAFF.t2, S8A, 'end'))
      .expect(409);
    expect(again.body.error.code).toBe('not_assigned');
  });

  it('checks the payload and who may ask', async () => {
    const bad = await as('admin')
      .post(
        '/approvals',
        change({ action: 'assign', role: 'subject_teacher', staffId: STAFF.t1, sectionId: S8A }),
      )
      .expect(400);
    expect(bad.body.error.details).toEqual(['payload.subjectId is required for a subject teacher']);
    await as('admin')
      .post(
        '/approvals',
        change({
          action: 'assign',
          role: 'class_teacher',
          staffId: STAFF.t1,
          sectionId: S8A,
          subjectId: MATH,
        }),
      )
      .expect(400);
    await as('admin')
      .post(
        '/approvals',
        change({ action: 'move', role: 'class_teacher', staffId: STAFF.t1, sectionId: S8A }),
      )
      .expect(400);
    // Teachers hold approvals.request but not staff.manage.
    await as('t1').post('/approvals', classTeacher(STAFF.t1, S8A)).expect(403);
    // A non-teaching member cannot be a class teacher; nothing is written.
    const rid = await request_('admin', classTeacher(STAFF.nts, S8A));
    expect((await approve(rid).expect(400)).body.error.code).toBe('invalid_teacher');
    // Older app requests without a staffId only record the decision.
    const legacy = await request_('admin', change({ cls: '8-A', docs: '—' }));
    expect((await approve(legacy).expect(200)).body.appliedRef).toBeNull();
  });

  it('PATCH /staff cannot set a new class-teacher section; clearing it ends the assignment', async () => {
    const moved = await as('admin').patch(`/staff/${STAFF.t1}`, { classTeacherOfSectionId: S8A });
    expect(moved.status).toBe(409);
    expect(moved.body.error.code).toBe('assignment_change_required');
    // Same section as now: nothing changes.
    await as('admin').patch(`/staff/${STAFF.t1}`, { classTeacherOfSectionId: S8B }).expect(200);
    expect((await open(STAFF.t1)).map((a) => a.section.id)).toEqual([S8B]);

    const cleared = await as('admin')
      .patch(`/staff/${STAFF.t1}`, { classTeacherOfSectionId: null })
      .expect(200);
    expect(cleared.body.classTeacherSectionId).toBeNull();
    expect(await open(STAFF.t1)).toEqual([]);
  });

  it('a new teacher’s class-teacher section becomes their first assignment', async () => {
    const res = await as('admin')
      .post('/staff', {
        fullName: 'Anjali Patil',
        staffType: 'teaching',
        classTeacherOfSectionId: S8A,
      })
      .expect(201);
    const items = await open(res.body.staff.id as string);
    expect(items).toEqual([
      expect.objectContaining({ type: 'class_teacher', approvalRequestId: null }),
    ]);

    // Deactivating a teacher ends every open assignment and frees the section.
    await as('admin')
      .patch(`/staff/${res.body.staff.id as string}`, { status: 'inactive' })
      .expect(200);
    expect(await open(res.body.staff.id as string)).toEqual([]);
    expect(await classTeacherColumn(res.body.staff.id as string)).toBeNull();
  });

  it('history cannot be rewritten or deleted by the app role', async () => {
    const { rows } = await owner.query<{ id: string }>(
      `SELECT id FROM teacher_assignments WHERE valid_to IS NOT NULL LIMIT 1`,
    );
    const closed = rows[0]!.id;
    await expect(
      withSchoolContext(prisma, SCHOOL_A, (tx) =>
        tx.teacherAssignment.update({ where: { id: closed }, data: { validTo: null } }),
      ),
    ).rejects.toThrow();
    await expect(
      withSchoolContext(prisma, SCHOOL_A, (tx) =>
        tx.teacherAssignment.update({ where: { id: closed }, data: { sectionId: S8A } }),
      ),
    ).rejects.toThrow();
    await expect(
      withSchoolContext(prisma, SCHOOL_A, (tx) =>
        tx.teacherAssignment.delete({ where: { id: closed } }),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it('does not cross schools', async () => {
    await as('adminB', SCHOOL_B)
      .get('/teacher-assignments')
      .expect(200)
      .expect(({ body }) => {
        expect(body.items).toEqual([]);
      });
    await as('adminB').get('/teacher-assignments').expect(404);
  });
});

describe('permission grants', () => {
  let grantId: string;

  it('Principal and Admin manage them; the grantable keys are listed', async () => {
    const res = await as('admin').get('/permission-grants').expect(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.grantable.map((p: { key: string }) => p.key)).toEqual(['inventory.manage']);
    await as('principal').get('/permission-grants').expect(200);
    await as('vp').get('/permission-grants').expect(403);
    await as('t1').get('/permission-grants').expect(403);
  });

  it('a grant gives one member one key, read live by the guard and shown in /v1/me', async () => {
    const tenancy = app.get(TenancyService);
    expect(await tenancy.checkAccess(SCHOOL_A, U.nts, 'inventory.manage')).toBe(
      'missing_permission',
    );
    expect(await perms('nts')).not.toContain('inventory.manage');

    const res = await as('admin')
      .post('/permission-grants', {
        userId: U.nts,
        permission: 'inventory.manage',
        reason: 'Store room',
      })
      .expect(201);
    grantId = res.body.id as string;
    expect(res.body).toMatchObject({
      userId: U.nts,
      userName: 'Ramesh Uikey',
      permission: 'inventory.manage',
      grantedByName: 'Kavita Joshi',
      reason: 'Store room',
      open: true,
      revokedAt: null,
    });
    expect(await tenancy.checkAccess(SCHOOL_A, U.nts, 'inventory.manage')).toBe('allowed');
    expect(await perms('nts')).toContain('inventory.manage');
    // Only that key, only that member.
    expect(await tenancy.checkAccess(SCHOOL_A, U.nts, 'staff.manage')).toBe('missing_permission');
    expect(await tenancy.checkAccess(SCHOOL_A, U.t1, 'inventory.manage')).toBe(
      'missing_permission',
    );
  });

  it('refuses keys that are not grantable, non-staff, and a second open grant', async () => {
    const dup = await as('admin')
      .post('/permission-grants', { userId: U.nts, permission: 'inventory.manage' })
      .expect(409);
    expect(dup.body.error.code).toBe('conflict');
    for (const permission of ['staff.manage', 'approvals.decide', 'permissions.grant', 'nope']) {
      const res = await as('admin')
        .post('/permission-grants', { userId: U.t1, permission })
        .expect(400);
      expect(res.body.error.code).toBe('not_grantable');
    }
    // The Principal has no staff record; School B's Admin is not a member here.
    for (const userId of [U.principal, U.adminB]) {
      const res = await as('admin')
        .post('/permission-grants', { userId, permission: 'inventory.manage' })
        .expect(400);
      expect(res.body.error.code).toBe('invalid_member');
    }
  });

  it('the database refuses what the API refuses', async () => {
    const { rows } = await owner.query<{ id: string }>(
      `SELECT id FROM permissions WHERE key = 'staff.manage'`,
    );
    await expect(
      withSchoolContext(prisma, SCHOOL_A, (tx) =>
        tx.userPermissionGrant.create({
          data: { schoolId: SCHOOL_A, userId: U.t1, permissionId: rows[0]!.id, grantedBy: U.admin },
        }),
      ),
    ).rejects.toThrow();
    await expect(
      withSchoolContext(prisma, SCHOOL_A, (tx) =>
        tx.userPermissionGrant.delete({ where: { id: grantId } }),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it('a revoke stops access at once and is kept as history', async () => {
    const tenancy = app.get(TenancyService);
    const res = await as('principal')
      .post(`/permission-grants/${grantId}/revoke`, { reason: 'Moved to the office' })
      .expect(200);
    expect(res.body).toMatchObject({
      open: false,
      revokedByName: 'Sunita Mahajan',
      revokeReason: 'Moved to the office',
    });
    expect(await tenancy.checkAccess(SCHOOL_A, U.nts, 'inventory.manage')).toBe(
      'missing_permission',
    );
    expect(await perms('nts')).not.toContain('inventory.manage');

    const again = await as('admin').post(`/permission-grants/${grantId}/revoke`).expect(409);
    expect(again.body.error.code).toBe('already_revoked');
    await as('admin')
      .post(`/permission-grants/${id('ff')}/revoke`)
      .expect(404);
    await as('adminB', SCHOOL_B).post(`/permission-grants/${grantId}/revoke`).expect(404);

    expect((await as('admin').get('/permission-grants').expect(200)).body.items).toEqual([]);
    const all = await as('admin').get('/permission-grants?includeRevoked=true').expect(200);
    expect(all.body.items).toHaveLength(1);

    // A new grant after a revoke is allowed.
    await as('admin')
      .post('/permission-grants', { userId: U.nts, permission: 'inventory.manage' })
      .expect(201);

    const audit = await owner.query<{ action: string; category: string; module: string }>(
      `SELECT action, category, module FROM audit_logs WHERE target_id = $1 ORDER BY action`,
      [grantId],
    );
    expect(audit.rows).toEqual([
      { action: 'permissions.granted', category: 'security', module: 'tenancy' },
      { action: 'permissions.revoked', category: 'security', module: 'tenancy' },
    ]);
  });

  it('Admin has inventory.manage by role', async () => {
    expect(await perms('admin')).toEqual(
      expect.arrayContaining(['inventory.manage', 'permissions.grant']),
    );
  });
});

describe('temporary password expiry', () => {
  const login = (identifier: string, password: string) =>
    http().post('/v1/auth/login').send({ identifier, password });

  it('a temporary password works for 7 days, then sign-in says only "invalid"', async () => {
    const res = await as('admin')
      .post('/staff', { fullName: 'Pooja Thakre', staffType: 'teaching' })
      .expect(201);
    const { username, temporaryPassword } = res.body.credentials as {
      username: string;
      temporaryPassword: string;
    };
    const userId = res.body.staff.userId as string;
    const first = await login(username, temporaryPassword).expect(200);
    expect(first.body.mustChangePassword).toBe(true);

    await owner.query(
      `UPDATE credentials SET temp_password_issued_at = now() - interval '6 days 23 hours'
       WHERE user_id = $1`,
      [userId],
    );
    await login(username, temporaryPassword).expect(200);

    await owner.query(
      `UPDATE credentials SET temp_password_issued_at = now() - interval '7 days 1 minute'
       WHERE user_id = $1`,
      [userId],
    );
    const expired = await login(username, temporaryPassword).expect(401);
    expect(expired.body.error).toMatchObject({
      code: 'invalid_credentials',
      message: 'Invalid login details',
    });
    const audit = await owner.query<{ metadata: Record<string, string> }>(
      `SELECT metadata FROM audit_logs WHERE action = 'auth.login_failed' AND actor_user_id = $1`,
      [userId],
    );
    expect(audit.rows.map((r) => r.metadata)).toEqual([{ reason: 'temporary_password_expired' }]);

    // A reset issues a new temporary password with a fresh 7 days.
    const reset = await as('admin')
      .post(`/staff/${res.body.staff.id as string}/reset-password`, {})
      .expect(201);
    const fresh = reset.body.credentials.temporaryPassword as string;
    await login(username, fresh).expect(200);

    // A chosen password never expires: the issue time is cleared.
    const signedIn = await login(username, fresh).expect(200);
    await http()
      .post('/v1/me/password')
      .set('Authorization', `Bearer ${signedIn.body.accessToken as string}`)
      .send({ currentPassword: fresh, newPassword: 'my-own-password-123' })
      .expect(204);
    const { rows } = await owner.query(
      `SELECT temp_password_issued_at FROM credentials WHERE user_id = $1`,
      [userId],
    );
    expect(rows[0].temp_password_issued_at).toBeNull();
  });

  it('temporary passwords issued before expiry existed (no issue time) still work', async () => {
    const res = await as('admin')
      .post('/staff', { fullName: 'Old Account', staffType: 'teaching' })
      .expect(201);
    const { username, temporaryPassword } = res.body.credentials as {
      username: string;
      temporaryPassword: string;
    };
    // Rows that existed before the migration have no issue time (the trigger keeps it as written
    // while the password itself does not change).
    await owner.query(
      `UPDATE credentials SET temp_password_issued_at = NULL, password_changed_at = now() - interval '30 days'
       WHERE user_id = $1`,
      [res.body.staff.userId],
    );
    await login(username, temporaryPassword).expect(200);
  });
});
