/**
 * Notices and the school calendar over HTTP (docs/api/5b-notices-holidays.md):
 * - notices: Principal, Vice Principal and Admin publish and withdraw; everyone reads current
 *   notices; students see notices for everyone, for students, or for their own section
 * - holidays come from approved holiday requests (added or changed on approval); events are added
 *   directly; entries are cancelled, never deleted
 * - attendance is refused on a holiday for students
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { todayInIndia } from '../src/common/dates.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c6-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  vp: id('a2'),
  admin: id('a3'),
  t1: id('a4'),
  nts: id('a6'),
  s1: id('a7'),
  s2: id('a8'),
  adminB: id('b2'),
};
const STAFF = { t1: id('d1'), nts: id('d3') };
const ST = { s1: id('f1'), s2: id('f2') };
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const DESIGNATION = id('c6');

const TODAY = todayInIndia();
const day = (n: number) =>
  new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth = {} as Record<keyof typeof U, string>;

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U, school = SCHOOL_A) => ({
  get: (path: string) => http().get(`/v1/schools/${school}${path}`).set('Authorization', auth[who]),
  post: (path: string, body: object = {}) =>
    http().post(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
  put: (path: string, body: object) =>
    http().put(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
  patch: (path: string, body: object) =>
    http().patch(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
});

const notice = (title: string, extra: object = {}) => ({ title, audience: 'all', ...extra });
const titles = (res: request.Response) => res.body.items.map((n: { title: string }) => n.title);
const holiday = (payload: object) => ({
  type: 'holiday',
  title: 'New holiday',
  scope: 'Whole school',
  detail: 'Holiday',
  payload,
});
const calendar = (who: keyof typeof U, extra = '') =>
  as(who).get(`/calendar-events?from=${day(-1)}&to=${day(60)}${extra}`);
async function audit(action: string) {
  const { rows } = await owner.query(
    `SELECT count(*)::int AS n FROM audit_logs WHERE action = $1`,
    [action],
  );
  return rows[0].n as number;
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9601', now()),
      ('${SCHOOL_B}', 'School B', 'sch9602', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Sunita Mahajan', now()), ('${U.vp}', 'Meera Kulkarni', now()),
      ('${U.admin}', 'Kavita Joshi', now()), ('${U.t1}', 'Rahul Deshmukh', now()),
      ('${U.nts}', 'Ramesh Uikey', now()), ('${U.s1}', 'Aarav Patil', now()),
      ('${U.s2}', 'Diya Shende', now()), ('${U.adminB}', 'Admin B', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL_A, U.principal, 'principal')}, ${member(SCHOOL_A, U.vp, 'vice_principal')},
      ${member(SCHOOL_A, U.admin, 'school_admin')}, ${member(SCHOOL_A, U.t1, 'teacher')},
      ${member(SCHOOL_A, U.nts, 'non_teaching_staff')}, ${member(SCHOOL_A, U.s1, 'student')},
      ${member(SCHOOL_A, U.s2, 'student')}, ${member(SCHOOL_B, U.adminB, 'school_admin')};
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL_A}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL_A}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'B', now());
    INSERT INTO staff_designations (id, school_id, name, updated_at) VALUES
      ('${DESIGNATION}', '${SCHOOL_A}', 'Store keeper', now());
    INSERT INTO staff (id, school_id, user_id, full_name, staff_type, designation_id,
        class_teacher_section_id, updated_at) VALUES
      ('${STAFF.t1}', '${SCHOOL_A}', '${U.t1}', 'Rahul Deshmukh', 'teaching', NULL, '${S8A}', now()),
      ('${STAFF.nts}', '${SCHOOL_A}', '${U.nts}', 'Ramesh Uikey', 'non_teaching', '${DESIGNATION}', NULL, now());
    INSERT INTO students (id, school_id, user_id, full_name, admission_number, status, updated_at) VALUES
      ('${ST.s1}', '${SCHOOL_A}', '${U.s1}', 'Aarav Patil', 'ADM-1', 'active', now()),
      ('${ST.s2}', '${SCHOOL_A}', '${U.s2}', 'Diya Shende', 'ADM-2', 'active', now());
    INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
        roll_number, started_on, updated_at) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${ST.s1}', '${YEAR}', '${S8A}', 1, '2026-04-01', now()),
      (gen_random_uuid(), '${SCHOOL_A}', '${ST.s2}', '${YEAR}', '${S8B}', 1, '2026-04-01', now());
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

describe('notices', () => {
  it('Principal, Vice Principal and Admin publish; teachers and non-teaching staff cannot', async () => {
    const a = await as('admin')
      .post('/notices', notice('Winter uniform', { important: true, body: 'From Monday' }))
      .expect(201);
    expect(a.body).toMatchObject({
      title: 'Winter uniform',
      body: 'From Monday',
      category: 'general',
      audience: 'all',
      important: true,
      publishOn: TODAY,
      expiresOn: null,
      status: 'published',
      state: 'current',
      createdBy: U.admin,
    });
    await as('principal')
      .post('/notices', notice('Sports meet', { audience: 'students' }))
      .expect(201);
    await as('vp')
      .post('/notices', notice('Staff meeting', { audience: 'teaching_staff', category: 'staff' }))
      .expect(201);
    await as('t1').post('/notices', notice('Nope')).expect(403);
    await as('nts').post('/notices', notice('Nope')).expect(403);
    expect(await audit('notices.published')).toBe(3);
  });

  it('checks audience sections and dates', async () => {
    const none = await as('admin')
      .post('/notices', notice('X', { audience: 'sections' }))
      .expect(400);
    expect(none.body.error.code).toBe('sections_mismatch');
    const extra = await as('admin')
      .post('/notices', notice('X', { sectionIds: [S8A] }))
      .expect(400);
    expect(extra.body.error.code).toBe('sections_mismatch');
    const unknown = await as('admin')
      .post('/notices', notice('X', { audience: 'sections', sectionIds: [id('99')] }))
      .expect(400);
    expect(unknown.body.error.code).toBe('section_not_found');
    const past = await as('admin')
      .post('/notices', notice('X', { publishOn: day(-1) }))
      .expect(400);
    expect(past.body.error.code).toBe('past_date');
    const order = await as('admin')
      .post('/notices', notice('X', { publishOn: day(3), expiresOn: day(2) }))
      .expect(400);
    expect(order.body.error.code).toBe('expiry_before_publish');
    await as('admin').post('/notices', notice('', {})).expect(400);
  });

  it('section notices reach only that section; scheduled ones only publishers', async () => {
    await as('admin')
      .post('/notices', notice('8-A picnic', { audience: 'sections', sectionIds: [S8A] }))
      .expect(201);
    await as('admin')
      .post('/notices', notice('8-B picnic', { audience: 'sections', sectionIds: [S8B] }))
      .expect(201);
    await as('admin')
      .post('/notices', notice('Annual day', { publishOn: day(5) }))
      .expect(201);

    const s1 = await as('s1').get('/notices').expect(200);
    expect(titles(s1).sort()).toEqual(['8-A picnic', 'Sports meet', 'Winter uniform']);
    const s2 = await as('s2').get('/notices').expect(200);
    expect(titles(s2).sort()).toEqual(['8-B picnic', 'Sports meet', 'Winter uniform']);
    // A teacher sees section notices only for the sections they teach (class teacher of 8-A).
    const t1 = await as('t1').get('/notices').expect(200);
    expect(titles(t1)).not.toContain('Annual day');
    expect(titles(t1)).toEqual(expect.arrayContaining(['Staff meeting', '8-A picnic']));
    expect(titles(t1)).not.toContain('8-B picnic');
    // Once they also teach a subject in 8-B, its notices reach them too.
    await owner.query(`
      INSERT INTO subjects (id, school_id, name, code, updated_at)
        VALUES ('${id('c7')}', '${SCHOOL_A}', 'Mathematics', 'MATH', now());
      INSERT INTO teacher_assignments (id, school_id, academic_year_id, staff_id, section_id,
          subject_id, type, valid_from)
        VALUES ('${id('c8')}', '${SCHOOL_A}', '${YEAR}', '${STAFF.t1}', '${S8B}', '${id('c7')}',
          'subject_teacher', '2026-04-01');
    `);
    expect(titles(await as('t1').get('/notices').expect(200))).toContain('8-B picnic');

    await as('admin')
      .post('/notices', notice('Store audit', { audience: 'non_teaching_staff' }))
      .expect(201);
    await as('admin')
      .post('/notices', notice('Fire drill', { audience: 'staff' }))
      .expect(201);
    expect(titles(await as('t1').get('/notices').expect(200))).toEqual(
      expect.not.arrayContaining(['Store audit']),
    );
    expect(titles(await as('t1').get('/notices').expect(200))).toContain('Fire drill');
    const nts = await as('nts').get('/notices').expect(200);
    expect(titles(nts).sort()).toEqual(['Fire drill', 'Store audit', 'Winter uniform']);
    expect(titles(await as('s1').get('/notices').expect(200))).not.toContain('Fire drill');

    const sch = await as('admin').get('/notices?state=scheduled').expect(200);
    expect(titles(sch)).toEqual(['Annual day']);
    expect(sch.body.items[0].state).toBe('scheduled');
    await as('t1').get('/notices?state=scheduled').expect(403);
  });

  it('expired notices move to their own list', async () => {
    await owner.query(
      `INSERT INTO notices (id, school_id, title, audience, publish_on, expires_on, created_by, updated_at)
       VALUES (gen_random_uuid(), $1, 'Diwali vacation', 'all', '2026-11-01', $2, $3, now())`,
      [SCHOOL_A, day(-1), U.admin],
    );
    const cur = await as('t1').get('/notices').expect(200);
    expect(titles(cur)).not.toContain('Diwali vacation');
    const exp = await as('t1').get('/notices?state=expired').expect(200);
    expect(titles(exp)).toEqual(['Diwali vacation']);
  });

  it('publishers edit a notice; sections stay fixed', async () => {
    const list = (await as('admin').get('/notices').expect(200)).body.items;
    const w = list.find((n: { title: string }) => n.title === 'Winter uniform');
    await as('t1').patch(`/notices/${w.id}`, { title: 'X' }).expect(403);
    const e = await as('principal')
      .patch(`/notices/${w.id}`, {
        title: 'Winter uniform from Monday',
        audience: 'students',
        expiresOn: day(4),
      })
      .expect(200);
    expect(e.body).toMatchObject({
      title: 'Winter uniform from Monday',
      audience: 'students',
      publishOn: TODAY,
      expiresOn: day(4),
      body: 'From Monday',
    });
    const cleared = await as('principal')
      .patch(`/notices/${w.id}`, { expiresOn: null })
      .expect(200);
    expect(cleared.body.expiresOn).toBeNull();
    const back = await as('admin')
      .patch(`/notices/${w.id}`, { publishOn: day(-2) })
      .expect(400);
    expect(back.body.error.code).toBe('past_date');
    const sec = await as('admin').patch(`/notices/${w.id}`, { audience: 'sections' }).expect(400);
    expect(sec.body.error.code).toBe('sections_fixed');
    const p8 = list.find((n: { title: string }) => n.title === '8-A picnic');
    const fixed = await as('admin').patch(`/notices/${p8.id}`, { audience: 'all' }).expect(400);
    expect(fixed.body.error.code).toBe('sections_fixed');
    await as('admin').patch(`/notices/${p8.id}`, { title: '8-A picnic (Friday)' }).expect(200);
    await as('admin')
      .patch(`/notices/${id('99')}`, { title: 'X' })
      .expect(404);
    expect(await audit('notices.updated')).toBe(3);
  });

  it('withdrawn notices disappear; withdrawing twice is 409', async () => {
    const all = await as('vp').get('/notices').expect(200);
    const target = all.body.items.find((n: { title: string }) => n.title === 'Sports meet');
    await as('t1').post(`/notices/${target.id}/withdraw`).expect(403);
    const w = await as('vp').post(`/notices/${target.id}/withdraw`).expect(200);
    expect(w.body).toMatchObject({ status: 'withdrawn', state: 'withdrawn' });
    expect(titles(await as('s1').get('/notices').expect(200))).not.toContain('Sports meet');
    const again = await as('admin').post(`/notices/${target.id}/withdraw`).expect(409);
    expect(again.body.error.code).toBe('already_withdrawn');
    expect(titles(await as('admin').get('/notices?state=withdrawn').expect(200))).toEqual([
      'Sports meet',
    ]);
    const edit = await as('admin').patch(`/notices/${target.id}`, { title: 'X' }).expect(409);
    expect(edit.body.error.code).toBe('withdrawn');
    await as('admin')
      .post(`/notices/${id('99')}/withdraw`)
      .expect(404);
  });

  it('another school sees nothing (404)', async () => {
    await as('adminB', SCHOOL_A).get('/notices').expect(404);
    expect((await as('adminB', SCHOOL_B).get('/notices').expect(200)).body.items).toEqual([]);
  });
});

describe('school calendar', () => {
  let founders: string;

  it('an Admin holiday request reaches the calendar only when approved', async () => {
    const req = await as('admin')
      .post(
        '/approvals',
        holiday({
          name: 'Founders day',
          kind: 'School holiday',
          audience: 'Whole school',
          from: day(10),
          note: 'School closed',
        }),
      )
      .expect(201);
    expect((await calendar('t1').expect(200)).body.items).toEqual([]);
    const ok = await as('vp').post(`/approvals/${req.body.request.id}/approve`).expect(200);
    founders = ok.body.appliedRef;
    const cal = await calendar('t1').expect(200);
    expect(cal.body.items).toEqual([
      expect.objectContaining({
        id: founders,
        name: 'Founders day',
        kind: 'school_holiday',
        holiday: true,
        audience: 'whole_school',
        startsOn: day(10),
        endsOn: day(10),
        description: 'School closed',
        status: 'active',
        approvalRequestId: req.body.request.id,
      }),
    ]);
    expect(await audit('calendar.holiday_added')).toBe(1);
  });

  it('vacations keep their range; single-day kinds ignore "to"; a Principal applies at once', async () => {
    const r = await as('principal')
      .post(
        '/approvals',
        holiday({
          name: 'Winter vacation',
          kind: 'Vacation',
          audience: 'Students only',
          from: day(20),
          to: day(25),
        }),
      )
      .expect(201);
    expect(r.body.request.status).toBe('approved');
    await as('principal')
      .post(
        '/approvals',
        holiday({ name: 'Republic Day', kind: 'Public holiday', from: day(30), to: day(31) }),
      )
      .expect(201);
    const items = (await calendar('s1').expect(200)).body.items;
    expect(items.find((e: { name: string }) => e.name === 'Winter vacation')).toMatchObject({
      kind: 'vacation',
      audience: 'students',
      startsOn: day(20),
      endsOn: day(25),
    });
    expect(items.find((e: { name: string }) => e.name === 'Republic Day')).toMatchObject({
      kind: 'public_holiday',
      startsOn: day(30),
      endsOn: day(30),
    });
  });

  it('a change request with eventId updates that holiday', async () => {
    const req = await as('admin')
      .post(
        '/approvals',
        holiday({
          name: 'Founders day (moved)',
          kind: 'School holiday',
          from: day(11),
          eventId: founders,
        }),
      )
      .expect(201);
    const ok = await as('principal').post(`/approvals/${req.body.request.id}/approve`).expect(200);
    expect(ok.body.appliedRef).toBe(founders);
    const e = (await calendar('admin').expect(200)).body.items.find(
      (x: { id: string }) => x.id === founders,
    );
    expect(e).toMatchObject({ name: 'Founders day (moved)', startsOn: day(11) });
  });

  it('refuses holiday requests with bad dates', async () => {
    const r = await as('admin')
      .post('/approvals', holiday({ name: 'X', from: 'soon' }))
      .expect(400);
    expect(r.body.error.code).toBe('validation_failed');
    await as('admin')
      .post('/approvals', holiday({ name: 'X', from: day(5), to: day(4) }))
      .expect(400);
  });

  it('events are added directly by Principal, VP or Admin', async () => {
    await as('t1')
      .post('/calendar-events', { name: 'PTM', startsOn: day(3) })
      .expect(403);
    const e = await as('admin')
      .post('/calendar-events', {
        name: 'Parent-teacher meeting',
        startsOn: day(3),
        description: '10 am',
      })
      .expect(201);
    expect(e.body).toMatchObject({
      kind: 'event',
      holiday: false,
      startsOn: day(3),
      endsOn: day(3),
    });
    const past = await as('vp')
      .post('/calendar-events', { name: 'Old', startsOn: day(-3) })
      .expect(400);
    expect(past.body.error.code).toBe('past_date');
    const range = await as('vp')
      .get(`/calendar-events?from=${day(0)}&to=${day(500)}`)
      .expect(400);
    expect(range.body.error.code).toBe('range_too_long');
  });

  it('cancelled entries leave the calendar but are kept', async () => {
    await as('t1').post(`/calendar-events/${founders}/cancel`).expect(403);
    await as('vp').post(`/calendar-events/${founders}/cancel`).expect(200);
    const list = (await calendar('t1').expect(200)).body.items.map((x: { id: string }) => x.id);
    expect(list).not.toContain(founders);
    const all = await calendar('admin', '&includeCancelled=true').expect(200);
    expect(all.body.items.find((x: { id: string }) => x.id === founders).status).toBe('cancelled');
    const again = await as('admin').post(`/calendar-events/${founders}/cancel`).expect(409);
    expect(again.body.error.code).toBe('already_cancelled');
    expect(await audit('calendar.cancelled')).toBe(1);
  });

  it('no attendance on a holiday for students; staff-only holidays do not block', async () => {
    await owner.query(
      `INSERT INTO calendar_events (id, school_id, name, kind, audience, starts_on, ends_on, updated_at)
       VALUES (gen_random_uuid(), $1, 'Staff training', 'school_holiday', 'staff', $2, $2, now())`,
      [SCHOOL_A, TODAY],
    );
    const sheet = { sectionId: S8A, date: TODAY, marks: [{ studentId: ST.s1, status: 'present' }] };
    await as('t1').put('/attendance/daily', sheet).expect(200);
    await owner.query(
      `INSERT INTO calendar_events (id, school_id, name, kind, starts_on, ends_on, updated_at)
       VALUES (gen_random_uuid(), $1, 'Local holiday', 'public_holiday', $2, $2, now())`,
      [SCHOOL_A, TODAY],
    );
    const res = await as('t1').put('/attendance/daily', sheet).expect(409);
    expect(res.body.error.code).toBe('holiday');
  });

  it('another school sees nothing (404)', async () => {
    await as('adminB', SCHOOL_A)
      .get(`/calendar-events?from=${day(0)}&to=${day(30)}`)
      .expect(404);
  });
});
