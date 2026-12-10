/**
 * Attendance over HTTP (docs/api/5a-attendance.md):
 * - daily sheet: the section's class teacher, whole roster, saving again replaces it (idempotent)
 * - period sheet: the subject teacher of that subject (or the class teacher); "mark same as class
 *   teacher" copies the daily sheet once, then the two sheets are independent
 * - teachers write only today's sheets; attendance.manage (Admin) corrects past days, audited
 * - Principal and Vice Principal read; non-teaching staff do not
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { todayInIndia } from '../src/common/dates.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const id = (suffix: string) => `0192f0c5-0000-7000-8000-${suffix.padStart(12, '0')}`;
const SCHOOL_A = id('a');
const SCHOOL_B = id('b');
const U = {
  principal: id('a1'),
  vp: id('a2'),
  admin: id('a3'),
  t1: id('a4'),
  t2: id('a5'),
  nts: id('a6'),
  adminB: id('b2'),
};
const STUDENT_USERS = [id('e1'), id('e2'), id('e3'), id('e4')];
const ST = [id('f1'), id('f2'), id('f3'), id('f4')]; // f1-f3 in 8A, f4 in 8B
const STAFF = { t1: id('d1'), t2: id('d2'), nts: id('d3') };
const YEAR = id('c1');
const CLASS_8 = id('c2');
const S8A = id('c3');
const S8B = id('c4');
const MATH = id('c5');
const SCIENCE = id('c7');
const DESIGNATION = id('c6');

const TODAY = todayInIndia();
const shift = (days: number) =>
  new Date(Date.parse(`${TODAY}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const YESTERDAY = shift(-1);
const TOMORROW = shift(1);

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
    http()
      .put(`/v1/schools/${school}${path}`)
      .set('Authorization', auth[who])
      .set('Idempotency-Key', 'k-1')
      .send(body),
});

const sheet = (...statuses: ('present' | 'absent')[]) =>
  statuses.map((status, i) => ({ studentId: ST[i]!, status }));
const daily = (date: string, marks = sheet('present', 'absent', 'present')) => ({
  sectionId: S8A,
  date,
  marks,
});
const period = (periodNo: number, subjectId: string, marks?: object[], date = TODAY) => ({
  sectionId: S8A,
  date,
  periodNo,
  subjectId,
  ...(marks && { marks }),
});

async function auditRows(action: string) {
  const { rows } = await owner.query<{ metadata: Record<string, unknown> }>(
    `SELECT metadata FROM audit_logs WHERE action = $1 ORDER BY created_at`,
    [action],
  );
  return rows;
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9501', now()),
      ('${SCHOOL_B}', 'School B', 'sch9502', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${U.principal}', 'Sunita Mahajan', now()),
      ('${U.vp}', 'Meera Kulkarni', now()),
      ('${U.admin}', 'Kavita Joshi', now()),
      ('${U.t1}', 'Rahul Deshmukh', now()),
      ('${U.t2}', 'Sneha Wankhede', now()),
      ('${U.nts}', 'Ramesh Uikey', now()),
      ('${U.adminB}', 'Admin B', now()),
      ${STUDENT_USERS.map((u, i) => `('${u}', 'Student ${i + 1}', now())`).join(',\n      ')};
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL_A, U.principal, 'principal')},
      ${member(SCHOOL_A, U.vp, 'vice_principal')},
      ${member(SCHOOL_A, U.admin, 'school_admin')},
      ${member(SCHOOL_A, U.t1, 'teacher')},
      ${member(SCHOOL_A, U.t2, 'teacher')},
      ${member(SCHOOL_A, U.nts, 'non_teaching_staff')},
      ${member(SCHOOL_B, U.adminB, 'school_admin')},
      ${STUDENT_USERS.map((u) => member(SCHOOL_A, u, 'student')).join(',\n      ')};
    INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
      ('${YEAR}', '${SCHOOL_A}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
    INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
      ('${CLASS_8}', '${SCHOOL_A}', 'Class 8', 8, now());
    INSERT INTO sections (id, school_id, academic_year_id, class_id, name, updated_at) VALUES
      ('${S8A}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'A', now()),
      ('${S8B}', '${SCHOOL_A}', '${YEAR}', '${CLASS_8}', 'B', now());
    INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
      ('${MATH}', '${SCHOOL_A}', 'Mathematics', 'MATH', now()),
      ('${SCIENCE}', '${SCHOOL_A}', 'Science', 'SCI', now());
    INSERT INTO staff_designations (id, school_id, name, updated_at) VALUES
      ('${DESIGNATION}', '${SCHOOL_A}', 'Store keeper', now());
    INSERT INTO staff (id, school_id, user_id, full_name, staff_type, designation_id,
        class_teacher_section_id, updated_at) VALUES
      ('${STAFF.t1}', '${SCHOOL_A}', '${U.t1}', 'Rahul Deshmukh', 'teaching', NULL, '${S8A}', now()),
      ('${STAFF.t2}', '${SCHOOL_A}', '${U.t2}', 'Sneha Wankhede', 'teaching', NULL, NULL, now()),
      ('${STAFF.nts}', '${SCHOOL_A}', '${U.nts}', 'Ramesh Uikey', 'non_teaching', '${DESIGNATION}', NULL, now());
    INSERT INTO teacher_assignments (id, school_id, academic_year_id, staff_id, section_id, subject_id,
        type, valid_from) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${YEAR}', '${STAFF.t1}', '${S8A}', NULL, 'class_teacher', '2026-04-01'),
      (gen_random_uuid(), '${SCHOOL_A}', '${YEAR}', '${STAFF.t2}', '${S8A}', '${MATH}', 'subject_teacher', '2026-04-01');
    INSERT INTO students (id, school_id, user_id, full_name, admission_number, status, updated_at) VALUES
      ${ST.map((s, i) => `('${s}', '${SCHOOL_A}', '${STUDENT_USERS[i]}', 'Student ${i + 1}', 'ADM-${i + 1}', 'active', now())`).join(',\n      ')};
    INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
        roll_number, started_on, updated_at) VALUES
      ${ST.map((s, i) => `(gen_random_uuid(), '${SCHOOL_A}', '${s}', '${YEAR}', '${i < 3 ? S8A : S8B}', ${i + 1}, '2026-04-01', now())`).join(',\n      ')};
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

describe('who teaches what', () => {
  it('the class teacher sees their section', async () => {
    const res = await as('t1').get('/attendance/mine').expect(200);
    expect(res.body.today).toBe(TODAY);
    expect(res.body.items).toEqual([
      { sectionId: S8A, className: 'Class 8', sectionName: 'A', classTeacher: true, subjects: [] },
    ]);
  });

  it('the subject teacher sees the section and subject', async () => {
    const res = await as('t2').get('/attendance/mine').expect(200);
    expect(res.body.items).toEqual([
      {
        sectionId: S8A,
        className: 'Class 8',
        sectionName: 'A',
        classTeacher: false,
        subjects: [{ id: MATH, name: 'Mathematics' }],
      },
    ]);
  });

  it('non-teaching staff cannot mark; the Principal only corrects, with a reason', async () => {
    await as('nts').get('/attendance/mine').expect(403);
    await as('nts').put('/attendance/daily', daily(TODAY)).expect(403);
    const p = await as('principal').put('/attendance/daily', daily(TODAY)).expect(400);
    expect(p.body.error.code).toBe('reason_required');
  });
});

describe('daily attendance', () => {
  it('copying before the class teacher took attendance is 409 daily_not_taken', async () => {
    const res = await as('t2')
      .post('/attendance/period/copy-from-daily', period(1, MATH))
      .expect(409);
    expect(res.body.error.code).toBe('daily_not_taken');
  });

  it('only the class teacher takes the daily sheet', async () => {
    const res = await as('t2').put('/attendance/daily', daily(TODAY)).expect(403);
    expect(res.body.error.code).toBe('not_class_teacher');
  });

  it('needs every student of the section, once, and nobody else', async () => {
    const missing = await as('t1')
      .put('/attendance/daily', daily(TODAY, sheet('present', 'absent')))
      .expect(400);
    expect(missing.body.error.code).toBe('marks_incomplete');
    const other = await as('t1')
      .put('/attendance/daily', daily(TODAY, sheet('present', 'absent', 'present', 'present')))
      .expect(400);
    expect(other.body.error.code).toBe('student_not_in_section');
    const twice = await as('t1')
      .put(
        '/attendance/daily',
        daily(TODAY, [...sheet('present', 'absent'), { studentId: ST[0], status: 'absent' }]),
      )
      .expect(400);
    expect(twice.body.error.code).toBe('duplicate_student');
    const late = await as('t1')
      .put('/attendance/daily', daily(TODAY, [{ studentId: ST[0], status: 'late' }] as never))
      .expect(400);
    expect(late.body.error.code).toBe('validation_failed');
  });

  it('saves the sheet; saving the same sheet again changes nothing', async () => {
    const first = await as('t1').put('/attendance/daily', daily(TODAY)).expect(200);
    expect(first.body).toMatchObject({
      kind: 'daily',
      date: TODAY,
      periodNo: null,
      subject: null,
      source: 'manual',
      takenBy: U.t1,
      present: 2,
      absent: 1,
    });
    const stamps = `SELECT student_id, updated_at FROM attendance_marks
      WHERE register_id = $1 ORDER BY student_id`;
    const before = (await owner.query(stamps, [first.body.id])).rows;
    const again = await as('t1').put('/attendance/daily', daily(TODAY)).expect(200);
    expect(again.body.id).toBe(first.body.id);
    // The one-statement upsert leaves unchanged marks untouched.
    expect((await owner.query(stamps, [first.body.id])).rows).toEqual(before);
    const changed = await as('t1')
      .put('/attendance/daily', daily(TODAY, sheet('absent', 'absent', 'present')))
      .expect(200);
    expect(changed.body).toMatchObject({ present: 1, absent: 2 });
    await as('t1').put('/attendance/daily', daily(TODAY)).expect(200);
    expect(again.body.marks).toEqual(expect.arrayContaining(first.body.marks));
    const { rows } = await owner.query(
      `SELECT count(*)::int AS n FROM attendance_marks WHERE register_id = $1`,
      [first.body.id],
    );
    expect(rows[0].n).toBe(3);
    expect(await auditRows('attendance.daily_saved')).toHaveLength(4);
  });

  it('a future day is refused; no teacher changes a past day, not even the class teacher', async () => {
    const future = await as('t1').put('/attendance/daily', daily(TOMORROW)).expect(400);
    expect(future.body.error.code).toBe('future_date');
    const past = await as('t1')
      .put('/attendance/daily', daily(shift(-2)))
      .expect(403);
    expect(past.body.error.code).toBe('day_closed');
  });

  it("a subject teacher's past period stays closed", async () => {
    const res = await as('t2')
      .put('/attendance/period', period(1, MATH, sheet('present', 'present', 'present'), YESTERDAY))
      .expect(403);
    expect(res.body.error.code).toBe('day_closed');
  });

  it('the Admin corrects only with a reason; the audit keeps each old and new status', async () => {
    const none = await as('admin')
      .put('/attendance/daily', daily(shift(-2)))
      .expect(400);
    expect(none.body.error.code).toBe('reason_required');
    const blank = await as('admin')
      .put('/attendance/daily', { ...daily(TODAY), reason: '  ' })
      .expect(400);
    expect(blank.body.error.code).toBe('reason_required');
    await as('admin')
      .put('/attendance/daily', { ...daily(shift(-2)), reason: 'Register was not entered' })
      .expect(200);
    await as('admin')
      .put('/attendance/daily', {
        ...daily(YESTERDAY, sheet('absent', 'absent', 'present')),
        reason: 'First entry',
      })
      .expect(200);
    const res = await as('admin')
      .put('/attendance/daily', { ...daily(YESTERDAY), reason: 'Student was in class' })
      .expect(200);
    expect(res.body.takenBy).toBe(U.admin);
    const { rows } = await owner.query<{
      metadata: Record<string, unknown>;
      reason: string;
      old_value: Record<string, unknown>;
      new_value: Record<string, unknown>;
    }>(
      `SELECT metadata, reason, old_value, new_value FROM audit_logs
        WHERE action = 'attendance.daily_saved' ORDER BY created_at DESC LIMIT 1`,
    );
    expect(rows[0]!.metadata).toMatchObject({ correction: true, present: 2, absent: 1 });
    expect(rows[0]!.reason).toBe('Student was in class');
    expect(rows[0]!.old_value).toEqual({ [ST[0]!]: 'absent' });
    expect(rows[0]!.new_value).toEqual({ [ST[0]!]: 'present' });
  });

  it('reset clears one mark the same day, audited; again is 404; the sheet is restored', async () => {
    const reset = { sectionId: S8A, date: TODAY, studentId: ST[1]! };
    const res = await as('t1').post('/attendance/reset', reset).expect(200);
    expect(res.body.marks.map((m: { studentId: string }) => m.studentId)).not.toContain(ST[1]);
    expect(res.body).toMatchObject({ present: 2, absent: 0 });
    const { rows } = await owner.query<{
      metadata: Record<string, unknown>;
      old_value: Record<string, unknown>;
      new_value: Record<string, unknown>;
    }>(
      `SELECT metadata, old_value, new_value FROM audit_logs
        WHERE action = 'attendance.mark_reset' ORDER BY created_at DESC LIMIT 1`,
    );
    expect(rows[0]!.metadata).toMatchObject({ correction: false });
    expect(rows[0]!.old_value).toEqual({ [ST[1]!]: 'absent' });
    expect(rows[0]!.new_value).toEqual({ [ST[1]!]: null });
    const again = await as('t1').post('/attendance/reset', reset).expect(404);
    expect(again.body.error.code).toBe('not_marked');
    await as('t1').put('/attendance/daily', daily(TODAY)).expect(200);
  });

  it('reset follows the edit rules: not another teacher, not a past day, Admin later with a reason', async () => {
    const today = { sectionId: S8A, date: TODAY, studentId: ST[0]! };
    const t2 = await as('t2').post('/attendance/reset', today).expect(403);
    expect(t2.body.error.code).toBe('not_class_teacher');
    const past = { ...today, date: YESTERDAY };
    const closed = await as('t1').post('/attendance/reset', past).expect(403);
    expect(closed.body.error.code).toBe('day_closed');
    const none = await as('admin').post('/attendance/reset', past).expect(400);
    expect(none.body.error.code).toBe('reason_required');
    const half = await as('admin')
      .post('/attendance/reset', { ...past, periodNo: 1, reason: 'x' })
      .expect(400);
    expect(half.body.error.code).toBe('bad_period');
    await as('admin')
      .post('/attendance/reset', { ...past, reason: 'Marked by mistake' })
      .expect(200);
    const { rows } = await owner.query<{ reason: string; metadata: Record<string, unknown> }>(
      `SELECT reason, metadata FROM audit_logs
        WHERE action = 'attendance.mark_reset' ORDER BY created_at DESC LIMIT 1`,
    );
    expect(rows[0]).toMatchObject({ reason: 'Marked by mistake', metadata: { correction: true } });
    await as('admin')
      .put('/attendance/daily', { ...daily(YESTERDAY), reason: 'Restored' })
      .expect(200);
  });

  it('the Principal corrects a past day and resets a mark like the Admin, audited', async () => {
    const res = await as('principal')
      .put('/attendance/daily', {
        ...daily(YESTERDAY, sheet('present', 'present', 'present')),
        reason: 'Checked with the class register',
      })
      .expect(200);
    expect(res.body.takenBy).toBe(U.principal);
    const { rows } = await owner.query<{
      actor_user_id: string;
      reason: string;
      old_value: Record<string, unknown>;
      new_value: Record<string, unknown>;
    }>(
      `SELECT actor_user_id, reason, old_value, new_value FROM audit_logs
        WHERE action = 'attendance.daily_saved' ORDER BY created_at DESC LIMIT 1`,
    );
    expect(rows[0]).toEqual({
      actor_user_id: U.principal,
      reason: 'Checked with the class register',
      old_value: { [ST[1]!]: 'absent' },
      new_value: { [ST[1]!]: 'present' },
    });
    const past = { sectionId: S8A, date: YESTERDAY, studentId: ST[1]! };
    await as('principal').post('/attendance/reset', past).expect(400);
    await as('principal')
      .post('/attendance/reset', { ...past, reason: 'Was on a school trip' })
      .expect(200);
    await as('principal')
      .put('/attendance/daily', { ...daily(YESTERDAY), reason: 'Restored' })
      .expect(200);
  });

  it('an unknown section is 404', async () => {
    const res = await as('admin')
      .put('/attendance/daily', { ...daily(TODAY), sectionId: id('99') })
      .expect(404);
    expect(res.body.error.code).toBe('section_not_found');
  });
});

describe('period attendance', () => {
  let dailyId: string;

  it('"mark same as class teacher" copies the daily sheet', async () => {
    const reg = await as('t2')
      .get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`)
      .expect(200);
    dailyId = reg.body.daily.id;
    const res = await as('t2')
      .post('/attendance/period/copy-from-daily', period(1, MATH))
      .expect(200);
    expect(res.body).toMatchObject({
      kind: 'period',
      periodNo: 1,
      subject: { id: MATH, name: 'Mathematics' },
      source: 'copied_from_daily',
      copiedFromId: dailyId,
      takenBy: U.t2,
      present: 2,
      absent: 1,
    });
    expect(await auditRows('attendance.period_copied')).toHaveLength(1);
  });

  it('after the copy the two sheets are independent', async () => {
    await as('t2')
      .put('/attendance/period', period(1, MATH, sheet('absent', 'absent', 'present')))
      .expect(200);
    const reg = await as('t2')
      .get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`)
      .expect(200);
    expect(reg.body.daily).toMatchObject({ present: 2, absent: 1 });
    expect(reg.body.periods).toHaveLength(1);
    expect(reg.body.periods[0]).toMatchObject({ periodNo: 1, present: 1, absent: 2 });
    expect(reg.body.roster.map((r: { studentId: string }) => r.studentId)).toEqual(ST.slice(0, 3));

    await as('t1')
      .put('/attendance/daily', daily(TODAY, sheet('present', 'present', 'present')))
      .expect(200);
    const after = await as('t2')
      .get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`)
      .expect(200);
    expect(after.body.periods[0]).toMatchObject({ present: 1, absent: 2 });
  });

  it('a subject teacher marks only their own subject', async () => {
    const res = await as('t2')
      .put('/attendance/period', period(2, SCIENCE, sheet('present', 'present', 'present')))
      .expect(403);
    expect(res.body.error.code).toBe('not_subject_teacher');
  });

  it('the class teacher may take any period; a taken period is not overwritten by another subject', async () => {
    await as('t1')
      .put('/attendance/period', period(2, SCIENCE, sheet('present', 'present', 'absent')))
      .expect(200);
    const res = await as('t2')
      .put('/attendance/period', period(2, MATH, sheet('present', 'present', 'present')))
      .expect(409);
    expect(res.body.error.code).toBe('period_taken');
  });

  it('Principal and Vice Principal read; non-teaching staff do not', async () => {
    const res = await as('vp')
      .get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`)
      .expect(200);
    expect(res.body.periods.map((p: { periodNo: number }) => p.periodNo)).toEqual([1, 2]);
    await as('principal').get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`).expect(200);
    await as('nts').get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`).expect(403);
  });

  it('another school sees nothing (404)', async () => {
    await as('adminB', SCHOOL_A)
      .get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`)
      .expect(404);
    const res = await as('adminB', SCHOOL_B)
      .get(`/attendance/registers?sectionId=${S8A}&date=${TODAY}`)
      .expect(404);
    expect(res.body.error.code).toBe('section_not_found');
  });
});

describe('month view', () => {
  const MONTH = TODAY.slice(0, 7);
  const url = (month = MONTH, section = S8A) =>
    `/attendance/month?sectionId=${section}&month=${month}`;

  it('the teacher sees each day, each student and the percentage', async () => {
    const res = await as('t2').get(url()).expect(200);
    expect(res.body).toMatchObject({ sectionId: S8A, month: MONTH, from: `${MONTH}-01` });
    const day = res.body.days.find((d: { date: string }) => d.date === TODAY);
    expect(day.present + day.absent).toBe(3);
    expect(day.absentIds).toHaveLength(day.absent);
    expect(res.body.students.map((s: { studentId: string }) => s.studentId)).toEqual(
      ST.slice(0, 3),
    );
    const sum = res.body.students.reduce(
      (t: number[], s: { present: number; absent: number }) => [
        t[0]! + s.present,
        t[1]! + s.absent,
      ],
      [0, 0],
    );
    const { summary } = res.body;
    expect([summary.present, summary.absent]).toEqual(sum);
    expect(summary.daysTaken).toBe(res.body.days.length);
    expect(summary.percent).toBe(
      Math.round((summary.present * 1000) / (summary.present + summary.absent)) / 10,
    );
  });

  it('a month without sheets has no days and no percentage', async () => {
    const res = await as('principal').get(url('2001-01')).expect(200);
    expect(res.body.days).toEqual([]);
    expect(res.body.summary).toMatchObject({ daysTaken: 0, present: 0, percent: null });
    expect(res.body.students[0]).toMatchObject({ present: 0, absent: 0, percent: null });
  });

  it('a bad month is 400; non-teaching staff 403; another school 404', async () => {
    const bad = await as('t1').get(url('2026-13')).expect(400);
    expect(bad.body.error.code).toBe('validation_failed');
    await as('nts').get(url()).expect(403);
    await as('adminB', SCHOOL_B).get(url()).expect(404);
  });
});

describe('history: months and one student', () => {
  const OCT = '2026-10-15';
  beforeAll(async () => {
    await as('admin')
      .put('/attendance/daily', {
        ...daily(OCT, sheet('present', 'absent', 'absent')),
        reason: 'Back-filled register',
      })
      .expect(200);
  });

  it('each month of the academic year so far, with the class percentage', async () => {
    const res = await as('t1').get(`/attendance/months?sectionId=${S8A}`).expect(200);
    expect(res.body).toMatchObject({ sectionId: S8A, from: '2026-04-01', to: TODAY });
    const months = res.body.months.map((m: { month: string }) => m.month);
    expect(months[0]).toBe('2026-04');
    expect(months.at(-1)).toBe(TODAY.slice(0, 7));
    expect(res.body.months[0]).toMatchObject({ daysTaken: 0, present: 0, percent: null });
    expect(res.body.months.find((m: { month: string }) => m.month === '2026-10')).toEqual({
      month: '2026-10',
      daysTaken: 1,
      present: 1,
      absent: 2,
      percent: 33.3,
    });
  });

  it('one student: each month, overall, and the days of a chosen month', async () => {
    const res = await as('t1')
      .get(`/attendance/students/${ST[0]}?sectionId=${S8A}&month=2026-10`)
      .expect(200);
    expect(res.body.student.studentId).toBe(ST[0]);
    expect(res.body.months.find((m: { month: string }) => m.month === '2026-10')).toEqual({
      month: '2026-10',
      present: 1,
      absent: 0,
      percent: 100,
    });
    const sum = res.body.months.reduce(
      (t: number[], m: { present: number; absent: number }) => [
        t[0]! + m.present,
        t[1]! + m.absent,
      ],
      [0, 0],
    );
    expect([res.body.overall.present, res.body.overall.absent]).toEqual(sum);
    expect(res.body.month).toMatchObject({
      month: '2026-10',
      days: [{ date: OCT, status: 'present' }],
      present: 1,
      absent: 0,
      percent: 100,
      holidays: [],
    });
    const plain = await as('principal')
      .get(`/attendance/students/${ST[1]}?sectionId=${S8A}`)
      .expect(200);
    expect(plain.body.month).toBeNull();
  });

  it('a student of another section is 404; non-teaching staff 403; another school 404', async () => {
    const other = await as('t1').get(`/attendance/students/${ST[3]}?sectionId=${S8A}`).expect(404);
    expect(other.body.error.code).toBe('student_not_in_section');
    await as('nts').get(`/attendance/months?sectionId=${S8A}`).expect(403);
    await as('adminB', SCHOOL_B).get(`/attendance/months?sectionId=${S8A}`).expect(404);
    await as('t1')
      .get(`/attendance/months?sectionId=${id('99')}`)
      .expect(404);
  });
});
