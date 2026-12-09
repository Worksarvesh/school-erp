/**
 * One school built the way a real Principal builds it, through the API (journeys only).
 * The Principal and a second school's Principal are inserted directly (registration is OTP +
 * platform verification, covered by its own int-spec). The Admin of the main school is inserted
 * as a member too, so journeys 2-8 test their own feature whatever Admin creation does (journey 1
 * covers Admin creation itself).
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { todayInIndia } from '../../../src/common/dates.js';
import type { PrismaClient } from '../../../src/generated/prisma/client.js';
import { bearer, createTestApp } from '../../support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from '../../support/test-db.js';

export const TODAY = todayInIndia();
export const day = (n: number) =>
  new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** 0 = Monday … 6 = Sunday, like the timetable's `day`. */
export const weekday = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
/** Today, or Monday when today is a Sunday. */
export const SCHOOL_DAY = weekday(TODAY) === 6 ? day(1) : TODAY;
/** The last Monday-Saturday before today. */
export const PAST_DAY = weekday(day(-1)) === 6 ? day(-2) : day(-1);

const uuid = (suffix: string) => `0192f0d0-0000-7000-8000-${suffix.padStart(12, '0')}`;
export const SCHOOL = uuid('a');
export const OTHER = uuid('b');
export const SCHOOL_CODE = 'sch9801';

export type Who =
  | 'principal'
  | 'vp'
  | 'admin'
  | 't1' // class teacher of 8A, teaches Mathematics in 8A
  | 't2' // teaches Science in 8B only
  | 'nts'
  | 's1' // 8A
  | 's2' // 8A
  | 's3' // 8B
  | 'principalB'
  | 'sB'; // student of the other school

export interface World {
  app: NestExpressApplication;
  owner: pg.Client;
  prisma: PrismaClient;
  auth: Partial<Record<Who | string, string>>;
  user: Partial<Record<Who | string, string>>;
  ids: {
    year: string;
    class8: string;
    s8A: string;
    s8B: string;
    math: string;
    science: string;
    designation: string;
    staff: Record<'t1' | 't2' | 'nts' | 'vp', string>;
    student: Record<'s1' | 's2' | 's3', string>;
  };
  credentials: Record<string, { username: string; temporaryPassword: string }>;
  http: () => ReturnType<typeof request>;
  as: (who: string, school?: string) => Client;
  q: <T extends object>(sql: string, params?: unknown[]) => Promise<T[]>;
  signIn: (key: string, userId: string) => Promise<void>;
  close: () => Promise<void>;
}

export interface Client {
  get: (path: string) => request.Test;
  post: (path: string, body?: object) => request.Test;
  put: (path: string, body: object) => request.Test;
  patch: (path: string, body: object) => request.Test;
}

/** Fails with the response body in the message, so a journey step says why it broke. */
export async function ok<T = Record<string, unknown>>(
  r: request.Test,
  status: number,
): Promise<T & Record<string, unknown>> {
  const res = await r;
  if (res.status !== status) {
    throw new Error(
      `${r.method} ${new URL(r.url).pathname} -> ${res.status} (expected ${status}): ${JSON.stringify(res.body)}`,
    );
  }
  return res.body as T & Record<string, unknown>;
}

const academicYear = () => {
  const y = +TODAY.slice(0, 4) - (+TODAY.slice(5, 7) < 4 ? 1 : 0);
  return {
    name: `${y}-${String(y + 1).slice(2)}`,
    startsOn: `${y}-04-01`,
    endsOn: `${y + 1}-03-31`,
  };
};

export async function buildWorld(): Promise<World> {
  const owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const P = uuid('a1');
  const ADMIN = uuid('a3');
  const PB = uuid('b1');
  const member = (school: string, user: string, role: string) =>
    `(gen_random_uuid(), '${school}', '${user}', '${role}', 'active', now())`;
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL}', 'Sunrise School', '${SCHOOL_CODE}', now()),
      ('${OTHER}', 'Other School', 'sch9802', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${P}', 'Sunita Mahajan', now()), ('${ADMIN}', 'Kavita Joshi', now()),
      ('${PB}', 'Other Principal', now());
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${member(SCHOOL, P, 'principal')}, ${member(SCHOOL, ADMIN, 'school_admin')},
      ${member(OTHER, PB, 'principal')};
  `);
  const prisma = appPrisma(6);
  const app = await createTestApp(prisma);
  const auth: World['auth'] = {};
  const user: World['user'] = { principal: P, admin: ADMIN, principalB: PB };
  for (const k of ['principal', 'admin', 'principalB'] as const)
    auth[k] = await bearer(app, user[k]!);

  const http = () => request(app.getHttpServer());
  const as = (who: string, school = SCHOOL): Client => {
    const url = (path: string) => (path.startsWith('/v1/') ? path : `/v1/schools/${school}${path}`);
    const set = (r: request.Test) => r.set('Authorization', auth[who] ?? 'Bearer none');
    return {
      get: (path) => set(http().get(url(path))),
      post: (path, body = {}) => set(http().post(url(path))).send(body),
      put: (path, body) => set(http().put(url(path))).send(body),
      patch: (path, body) => set(http().patch(url(path))).send(body),
    };
  };
  const q = async <T extends object>(sql: string, params: unknown[] = []) =>
    (await owner.query<T & pg.QueryResultRow>(sql, params)).rows;
  /** A user the API created: skip the temporary-password change and get a token. */
  const signIn = async (key: string, userId: string) => {
    await owner.query(`UPDATE credentials SET must_change_password = false WHERE user_id = $1`, [
      userId,
    ]);
    user[key] = userId;
    auth[key] = await bearer(app, userId);
  };
  const userOf = async (table: 'staff' | 'students', id: string) =>
    (await q<{ user_id: string }>(`SELECT user_id FROM ${table} WHERE id = $1`, [id]))[0]!.user_id;

  // The Principal sets up the school (Principal changes apply directly).
  const p = as('principal');
  const year = await ok<{ id: string }>(
    p.post('/academic-years', { ...academicYear(), status: 'active' }),
    201,
  );
  await ok(
    p.post('/classes/bulk', {
      academicYearId: year.id,
      classes: [{ name: 'Class 8', grade: 8 }],
      sectionNames: ['A', 'B'],
    }),
    201,
  );
  const sections = (
    await ok<{ items: { id: string; name: string; classId: string }[] }>(
      p.get(`/sections?academicYearId=${year.id}`),
      200,
    )
  ).items;
  const s8A = sections.find((s) => s.name === 'A')!.id;
  const s8B = sections.find((s) => s.name === 'B')!.id;
  const class8 = sections[0]!.classId;
  const math = (
    await ok<{ id: string }>(p.post('/subjects', { name: 'Mathematics', code: 'MATH' }), 201)
  ).id;
  const science = (
    await ok<{ id: string }>(p.post('/subjects', { name: 'Science', code: 'SCI' }), 201)
  ).id;
  await ok(p.put(`/classes/${class8}/subjects`, { subjectIds: [math, science] }), 200);
  const designation = (
    await ok<{ id: string }>(p.post('/staff-designations', { name: 'Clerk' }), 201)
  ).id;

  const credentials: World['credentials'] = {};
  const addStaff = async (key: string, body: object) => {
    const res = await ok<{
      staff: { id: string };
      credentials: { username: string; temporaryPassword: string };
    }>(p.post('/staff', body), 201);
    credentials[key] = res.credentials;
    await signIn(key, await userOf('staff', res.staff.id));
    return res.staff.id;
  };
  const staff = {
    vp: await addStaff('vp', { fullName: 'Meera Kulkarni', staffType: 'vice_principal' }),
    t1: await addStaff('t1', {
      fullName: 'Rahul Deshmukh',
      staffType: 'teaching',
      subjectIds: [math],
      classTeacherOfSectionId: s8A,
    }),
    t2: await addStaff('t2', {
      fullName: 'Sneha Wankhede',
      staffType: 'teaching',
      subjectIds: [science],
    }),
    nts: await addStaff('nts', {
      fullName: 'Ramesh Uikey',
      staffType: 'non_teaching',
      designationId: designation,
    }),
  };
  const addStudent = async (key: string, n: number, sectionId: string) => {
    const res = await ok<{
      student: { id: string };
      credentials: { username: string; temporaryPassword: string };
    }>(
      p.post('/students', {
        fullName: `Student ${n}`,
        admissionNumber: `ADM-${n}`,
        sectionId,
        rollNumber: n,
      }),
      201,
    );
    credentials[key] = res.credentials;
    await signIn(key, await userOf('students', res.student.id));
    return res.student.id;
  };
  const student = {
    s1: await addStudent('s1', 1, s8A),
    s2: await addStudent('s2', 2, s8A),
    s3: await addStudent('s3', 3, s8B),
  };
  // Weekly timetable: t1 Mathematics in 8A period 1, t2 Science in 8B period 2, Monday-Saturday.
  await ok(
    p.put('/timetable', {
      config: { periods: 3, periodMinutes: 40, startsAt: '08:00', breakAfter: 2, breakMinutes: 15 },
      slots: [0, 1, 2, 3, 4, 5].flatMap((d) => [
        { sectionId: s8A, day: d, periodNo: 1, staffId: staff.t1, subjectId: math },
        { sectionId: s8B, day: d, periodNo: 2, staffId: staff.t2, subjectId: science },
      ]),
    }),
    200,
  );

  // The other school: one year, class, section and student, for cross-school checks.
  const pb = as('principalB', OTHER);
  const yearB = await ok<{ id: string }>(
    pb.post('/academic-years', { ...academicYear(), status: 'active' }),
    201,
  );
  await ok(
    pb.post('/classes/bulk', {
      academicYearId: yearB.id,
      classes: [{ name: 'Class 8', grade: 8 }],
      sectionNames: ['A'],
    }),
    201,
  );
  const sB = (
    await ok<{ items: { id: string }[] }>(pb.get(`/sections?academicYearId=${yearB.id}`), 200)
  ).items[0]!.id;
  const studentB = await ok<{ student: { id: string } }>(
    pb.post('/students', {
      fullName: 'Other Student',
      admissionNumber: 'B-1',
      sectionId: sB,
      rollNumber: 1,
    }),
    201,
  );
  await signIn('sB', await userOf('students', studentB.student.id));

  return {
    app,
    owner,
    prisma,
    auth,
    user,
    ids: { year: year.id, class8, s8A, s8B, math, science, designation, staff, student },
    credentials,
    http,
    as,
    q,
    signIn,
    close: async () => {
      await app.close();
      await prisma.$disconnect();
      await owner.end();
    },
  };
}

/**
 * A school-issued account's first sign-in, as the apps do it: username + temporary password,
 * then the user's own password, then a fresh sign-in with it.
 */
export async function firstSignIn(
  w: World,
  credentials: { username: string; temporaryPassword: string },
  newPassword: string,
): Promise<{ accessToken: string }> {
  const login = await ok<{ accessToken: string; mustChangePassword: boolean }>(
    w
      .http()
      .post('/v1/auth/login')
      .send({ identifier: credentials.username, password: credentials.temporaryPassword }),
    200,
  );
  expect(login.mustChangePassword).toBe(true);
  await ok(
    w
      .http()
      .post('/v1/me/password')
      .set('Authorization', `Bearer ${login.accessToken}`)
      .send({ currentPassword: credentials.temporaryPassword, newPassword }),
    204,
  );
  const again = await ok<{ accessToken: string; mustChangePassword: boolean }>(
    w
      .http()
      .post('/v1/auth/login')
      .send({ identifier: credentials.username, password: newPassword }),
    200,
  );
  expect(again.mustChangePassword).toBe(false);
  return again;
}
