/**
 * Timetable, staff leave and substitute cover over HTTP (docs/api/7a-leave-substitution.md):
 * - the timetable is saved whole; a teacher is never booked twice in a period
 * - staff apply for leave; the Principal or a VP decides (never the Admin), never their own;
 *   reject needs a reason
 * - an approved leave lists the periods to cover; only free teachers can be assigned
 * - the substitute takes the class's attendance in the first period, on that date only, and a
 *   sheet someone else saved is read-only; changes move the access and notify both teachers
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { todayInIndia } from '../src/common/dates.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c7-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL = id('a');
const OTHER = id('b');
const U = {
  principal: id('a1'),
  admin: id('a2'),
  t1: id('a3'),
  t2: id('a4'),
  t3: id('a5'),
  nts: id('a6'),
  /** Principal of school B: holds leave.decide and substitutions.manage there. */
  adminB: id('b1'),
  vp: id('a7'),
};
const STAFF = {
  t1: id('d1'),
  t2: id('d2'),
  t3: id('d3'),
  nts: id('d4'),
  admin: id('d5'),
  vp: id('d6'),
};
const STUDENT_USERS = [id('e1'), id('e2')];
const ST = [id('f1'), id('f2')];
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const MATH = id('c5');
const DESIGNATION = id('c6');

const TODAY = todayInIndia();
const day = (n: number) =>
  new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const weekday = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
/** The first Monday-Saturday from today on (equals TODAY except on a Sunday). */
const SCHOOL_DAY = weekday(TODAY) === 6 ? day(1) : TODAY;
const D = weekday(SCHOOL_DAY);

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
const auth = {} as Record<keyof typeof U, string>;

const http = () => request(app.getHttpServer());
const as = (who: keyof typeof U, school = SCHOOL) => ({
  get: (path: string) => http().get(`/v1/schools/${school}${path}`).set('Authorization', auth[who]),
  post: (path: string, body: object = {}) =>
    http().post(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
  put: (path: string, body: object) =>
    http().put(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
  patch: (path: string, body: object) =>
    http().patch(`/v1/schools/${school}${path}`).set('Authorization', auth[who]).send(body),
});

const CONFIG = {
  periods: 3,
  periodMinutes: 40,
  startsAt: '08:00',
  breakAfter: 2,
  breakMinutes: 15,
};
const slot = (sectionId: string, periodNo: number, staffId: string) => ({
  sectionId,
  day: D,
  periodNo,
  staffId,
  subjectId: MATH,
});
const marks = ST.map((studentId, i) => ({ studentId, status: i ? 'absent' : 'present' }));

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL}', 'School A', 'sch9701', now()), ('${OTHER}', 'School B', 'sch9702', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Sunita', now()), ('${U.admin}', 'Kavita', now()),
      ('${U.t1}', 'Rahul', now()), ('${U.t2}', 'Sneha', now()), ('${U.t3}', 'Amol', now()),
      ('${U.nts}', 'Ramesh', now()), ('${U.adminB}', 'Admin B', now()), ('${U.vp}', 'Vikram', now()),
      ${STUDENT_USERS.map((u, i) => `('${u}', 'Student ${i + 1}', now())`).join(', ')};
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL, U.principal, 'principal')}, ${member(SCHOOL, U.admin, 'school_admin')},
      ${member(SCHOOL, U.t1, 'teacher')}, ${member(SCHOOL, U.t2, 'teacher')},
      ${member(SCHOOL, U.t3, 'teacher')}, ${member(SCHOOL, U.nts, 'non_teaching_staff')},
      ${member(OTHER, U.adminB, 'principal')}, ${member(SCHOOL, U.vp, 'vice_principal')},
      ${STUDENT_USERS.map((u) => member(SCHOOL, u, 'student')).join(', ')};
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL}', '${YEAR}', '${CLASS_8}', 'B', now());
    INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
      ('${MATH}', '${SCHOOL}', 'Mathematics', 'MATH', now());
    INSERT INTO staff_designations (id, school_id, name, updated_at) VALUES
      ('${DESIGNATION}', '${SCHOOL}', 'Store keeper', now());
    INSERT INTO staff (id, school_id, user_id, full_name, staff_type, designation_id,
        class_teacher_section_id, updated_at) VALUES
      ('${STAFF.t1}', '${SCHOOL}', '${U.t1}', 'Rahul', 'teaching', NULL, '${S8A}', now()),
      ('${STAFF.t2}', '${SCHOOL}', '${U.t2}', 'Sneha', 'teaching', NULL, NULL, now()),
      ('${STAFF.t3}', '${SCHOOL}', '${U.t3}', 'Amol', 'teaching', NULL, NULL, now()),
      ('${STAFF.nts}', '${SCHOOL}', '${U.nts}', 'Ramesh', 'non_teaching', '${DESIGNATION}', NULL, now()),
      ('${STAFF.admin}', '${SCHOOL}', '${U.admin}', 'Kavita', 'non_teaching', '${DESIGNATION}', NULL, now()),
      ('${STAFF.vp}', '${SCHOOL}', '${U.vp}', 'Vikram', 'non_teaching', '${DESIGNATION}', NULL, now());
    INSERT INTO staff_subjects (id, school_id, staff_id, subject_id) VALUES
      (gen_random_uuid(), '${SCHOOL}', '${STAFF.t2}', '${MATH}');
    INSERT INTO students (id, school_id, user_id, full_name, admission_number, status, updated_at) VALUES
      ${ST.map((s, i) => `('${s}', '${SCHOOL}', '${STUDENT_USERS[i]}', 'Student ${i + 1}', 'ADM-${i + 1}', 'active', now())`).join(', ')};
    INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
        roll_number, started_on, updated_at) VALUES
      ${ST.map((s, i) => `(gen_random_uuid(), '${SCHOOL}', '${s}', '${YEAR}', '${S8A}', ${i + 1}, '2026-04-01', now())`).join(', ')};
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

let leaveId = '';
let subId = '';

describe('timetable', () => {
  it('only managers save it; a teacher cannot be booked twice in a period', async () => {
    const slots = [slot(S8A, 1, STAFF.t1), slot(S8A, 2, STAFF.t1), slot(S8B, 2, STAFF.t3)];
    await as('t1').put('/timetable', { config: CONFIG, slots }).expect(403);
    const clash = await as('admin')
      .put('/timetable', { config: CONFIG, slots: [...slots, slot(S8B, 1, STAFF.t1)] })
      .expect(409);
    expect(clash.body.error.code).toBe('teacher_clash');
    const nts = await as('admin')
      .put('/timetable', { config: CONFIG, slots: [slot(S8A, 1, STAFF.nts)] })
      .expect(400);
    expect(nts.body.error.code).toBe('not_a_teacher');
    await as('admin').put('/timetable', { config: CONFIG, slots }).expect(200);
    const res = await as('t2').get('/timetable').expect(200);
    expect(res.body.config).toEqual(CONFIG);
    expect(res.body.slots).toHaveLength(3);
  });
});

describe('leave', () => {
  it('a teacher applies; deciders are notified; overlapping leave is refused', async () => {
    const body = { leaveType: 'sick', from: SCHOOL_DAY, to: SCHOOL_DAY, reason: 'Fever' };
    const res = await as('t1').post('/leave', body).expect(201);
    leaveId = res.body.id;
    expect(res.body).toMatchObject({ status: 'pending', staffName: 'Rahul' });
    const again = await as('t1').post('/leave', body).expect(409);
    expect(again.body.error.code).toBe('overlap');
    for (const decider of ['principal', 'vp'] as const) {
      const note = await as(decider).get('/notifications').expect(200);
      expect(note.body.unread).toBe(1);
      expect(note.body.items[0].title).toBe('Rahul applied for leave');
    }
    const admin = await as('admin').get('/notifications').expect(200);
    expect(admin.body.unread).toBe(0);
  });

  it('the Admin cannot decide or list staff leave (Principal and VP only)', async () => {
    await as('admin').get('/leave').expect(403);
    await as('admin').get(`/leave/${leaveId}`).expect(403);
    await as('admin').post(`/leave/${leaveId}/approve`).expect(403);
    await as('admin').post(`/leave/${leaveId}/reject`, { reason: 'No' }).expect(403);
    await as('principal').get(`/leave/${leaveId}`).expect(200);
  });

  it('shows the periods to cover before approval', async () => {
    const res = await as('vp').get(`/leave/${leaveId}`).expect(200);
    expect(res.body.periods.map((p: { periodNo: number }) => p.periodNo)).toEqual([1, 2]);
    expect(res.body.periods[0]).toMatchObject({
      sectionLabel: '8-A',
      subjectName: 'Mathematics',
      attendancePeriod: true,
      substitution: null,
      from: '08:00',
      to: '08:40',
    });
    const list = await as('vp').get('/leave?status=pending').expect(200);
    expect(list.body.items[0].affectedPeriods).toBe(2);
  });

  it('rejecting needs a reason; nobody decides their own leave; teachers cannot decide', async () => {
    await as('t2').post(`/leave/${leaveId}/approve`).expect(403);
    await as('vp').post(`/leave/${leaveId}/reject`, {}).expect(400);
    const own = await as('vp')
      .post('/leave', { leaveType: 'casual', from: day(20), to: day(20), reason: 'Work' })
      .expect(201);
    const res = await as('vp').post(`/leave/${own.body.id}/approve`).expect(403);
    expect(res.body.error.code).toBe('own_request');
    await as('principal').post(`/leave/${own.body.id}/reject`, { reason: 'Exams' }).expect(200);
    const mine = await as('vp').get('/leave/mine').expect(200);
    expect(mine.body.items[0]).toMatchObject({
      status: 'rejected',
      rejectReason: 'Exams',
      decidedByName: 'Principal',
    });
  });

  it('only free teachers can be assigned, and only after approval', async () => {
    const early = await as('admin')
      .post('/substitutions', {
        date: SCHOOL_DAY,
        sectionId: S8A,
        periodNo: 1,
        substituteStaffId: STAFF.t2,
      })
      .expect(409);
    expect(early.body.error.code).toBe('teacher_not_on_leave');
    await as('vp').post(`/leave/${leaveId}/approve`).expect(200);
    const twice = await as('principal').post(`/leave/${leaveId}/approve`).expect(409);
    expect(twice.body.error.code).toBe('not_pending');
    const p1 = await as('admin')
      .get(`/substitutions/free?date=${SCHOOL_DAY}&periodNo=1&subjectId=${MATH}`)
      .expect(200);
    expect(p1.body.items.map((t: { fullName: string }) => t.fullName)).toEqual(['Sneha', 'Amol']);
    expect(p1.body.items[0].sameSubject).toBe(true);
    expect(typeof p1.body.items[0].subjects[0]).toBe('string');
    const p2 = await as('admin')
      .get(`/substitutions/free?date=${SCHOOL_DAY}&periodNo=2`)
      .expect(200);
    expect(p2.body.items.map((t: { fullName: string }) => t.fullName)).toEqual(['Sneha']);
    const busy = await as('admin')
      .post('/substitutions', {
        date: SCHOOL_DAY,
        sectionId: S8A,
        periodNo: 2,
        substituteStaffId: STAFF.t3,
      })
      .expect(409);
    expect(busy.body.error.code).toBe('not_free');
  });

  it('assigning notifies the substitute; a change moves the cover', async () => {
    const res = await as('admin')
      .post('/substitutions', {
        date: SCHOOL_DAY,
        sectionId: S8A,
        periodNo: 1,
        substituteStaffId: STAFF.t3,
      })
      .expect(201);
    expect(res.body).toMatchObject({ substituteName: 'Amol', attendancePeriod: true });
    const first = await as('t3').get('/notifications').expect(200);
    expect(first.body.items[0].title).toBe('You have a substitution');
    const changed = await as('admin')
      .patch(`/substitutions/${res.body.id}`, { substituteStaffId: STAFF.t2 })
      .expect(200);
    subId = changed.body.id;
    const removed = await as('t3').get('/notifications').expect(200);
    expect(removed.body.items[0].title).toBe('Substitution cancelled');
    const today = await as('admin').get(`/substitutions?date=${SCHOOL_DAY}`).expect(200);
    expect(today.body).toMatchObject({ covered: 1, uncovered: 1, absentTeachers: 1 });
    const mine = await as('t2').get(`/substitutions/mine?date=${SCHOOL_DAY}`).expect(200);
    expect(mine.body.items).toHaveLength(1);
    expect((await as('t3').get(`/substitutions/mine?date=${SCHOOL_DAY}`)).body.items).toEqual([]);
  });

  it.runIf(SCHOOL_DAY === TODAY)(
    'the substitute takes attendance, shown as substitute',
    async () => {
      await as('t3').put('/attendance/daily', { sectionId: S8A, date: TODAY, marks }).expect(403);
      const view = await as('t2').get(`/attendance/substitute/${subId}`).expect(200);
      expect(view.body).toMatchObject({ canMark: true, daily: null });
      expect(view.body.roster).toHaveLength(2);
      const saved = await as('t2')
        .put('/attendance/daily', { sectionId: S8A, date: TODAY, marks })
        .expect(200);
      expect(saved.body.bySubstitute).toBe(true);
      const again = await as('t2').get(`/attendance/substitute/${subId}`).expect(200);
      expect(again.body.daily).toMatchObject({ takenByName: 'Sneha', bySubstitute: true });
      const status = await as('admin').get(`/attendance/daily-status?date=${TODAY}`).expect(200);
      expect(status.body.marked).toEqual([
        {
          sectionId: S8A,
          takenByName: 'Sneha',
          bySubstitute: true,
          present: marks.filter((m: { status: string }) => m.status === 'present').length,
          total: marks.length,
        },
      ]);
    },
  );

  it.runIf(SCHOOL_DAY === TODAY)(
    'a sheet someone else saved is read-only for the substitute',
    async () => {
      await as('t1').put('/attendance/daily', { sectionId: S8A, date: TODAY, marks }).expect(200);
      const view = await as('t2').get(`/attendance/substitute/${subId}`).expect(200);
      expect(view.body.canMark).toBe(false);
      const res = await as('t2')
        .put('/attendance/daily', { sectionId: S8A, date: TODAY, marks })
        .expect(409);
      expect(res.body.error.code).toBe('already_marked');
    },
  );

  it('cancelling removes the access; another school sees nothing', async () => {
    await as('adminB', OTHER).get(`/leave/${leaveId}`).expect(404);
    await as('adminB', OTHER).post(`/substitutions/${subId}/cancel`).expect(404);
    await as('admin').post(`/substitutions/${subId}/cancel`).expect(200);
    await as('t2').get(`/attendance/substitute/${subId}`).expect(404);
    const gone = await as('admin').post(`/substitutions/${subId}/cancel`).expect(409);
    expect(gone.body.error.code).toBe('cancelled');
  });
});
