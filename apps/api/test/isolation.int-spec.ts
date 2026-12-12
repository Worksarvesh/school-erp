/**
 * Step 1.6: tenant isolation suite (design section 3, "Tests").
 *
 * Two schools. Discovers every route the app serves and every table with RLS, so new endpoints and
 * tables are covered without editing this file:
 * - every /v1/schools/:schoolId/... route returns 401 signed out and 404 across schools, and
 *   works for a member with every role in their own school (positive control)
 * - every other route is on an explicit allowlist; platform routes return 401 signed out, 403 to
 *   school members, and work for platform staff
 * - every table with a school_id column has RLS, and every RLS table returns no rows without
 *   context (or refuses the app role outright) and no other-school rows inside a school context
 * - except GLOBAL_REFERENCE_TABLES, which the app role may read without context and never write
 *
 * If this file fails after you add a route or table, fix the route or table, not the test.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import { withSchoolContext } from '../src/database/school-context.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { Role } from '../src/generated/prisma/enums.js';
import { isSchoolRoute, type ServedRoute, servedRoutes } from './support/routes.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const SCHOOL_A = '0192f0a4-0000-7000-8000-00000000000a';
const SCHOOL_B = '0192f0a4-0000-7000-8000-00000000000b';
const ADMIN_A = '0192f0a4-0000-7000-8000-0000000000a1'; // every role in A
const ADMIN_B = '0192f0a4-0000-7000-8000-0000000000b1'; // every role in B
const SOME_ID = '0192f0a4-0000-7000-8000-0000000000ff'; // fills any other path param
const VERIFIER = '0192f0a4-0000-7000-8000-0000000000c1'; // platform staff, no school membership
const SUPER_ADMIN = '0192f0a4-0000-7000-8000-0000000000c2'; // platform Super Admin

/**
 * Routes outside /v1/schools/:schoolId. Adding one here is a security review decision.
 * `authenticated` routes must return 401 signed out (checked below). `public` routes must not
 * reveal whether an account exists (checked per route in auth.int-spec.ts and otp.int-spec.ts).
 * `platform` routes must return 401 signed out and 403 to a school member (checked below).
 */
const NON_SCHOOL_ROUTES: Record<string, 'public' | 'authenticated' | 'platform'> = {
  'GET /v1': 'public',
  'GET /v1/auth/options': 'public',
  'POST /v1/auth/login': 'public',
  'POST /v1/auth/otp/request': 'public',
  'POST /v1/auth/otp/verify': 'public',
  'POST /v1/auth/refresh': 'public',
  'POST /v1/auth/password-reset': 'public',
  'POST /v1/auth/logout': 'authenticated',
  'POST /v1/auth/logout-all': 'authenticated',
  'GET /v1/me': 'authenticated',
  'GET /v1/me/sessions': 'authenticated',
  'DELETE /v1/me/sessions/:sessionId': 'authenticated',
  'POST /v1/me/password': 'authenticated',
  'POST /v1/me/password/skip': 'authenticated',
  'PATCH /v1/me/preferences': 'authenticated',
  'GET /v1/me/student': 'authenticated',
  'GET /v1/me/school-verification-requests': 'authenticated',
  'POST /v1/me/school-verification-requests': 'authenticated',
  'GET /v1/directory/schools': 'authenticated',
  'GET /v1/school-directory': 'authenticated',
  'GET /v1/school-directory/states': 'authenticated',
  'GET /v1/school-directory/states/:stateCode/districts': 'authenticated',
  'GET /v1/school-directory/states/:stateCode/districts/:district/blocks': 'authenticated',
  'GET /v1/school-directory/:udiseCode': 'authenticated',
  'GET /v1/curriculum/textbooks': 'authenticated',
  'GET /v1/curriculum/textbooks/:bookId': 'authenticated',
  'GET /v1/curriculum/subjects': 'authenticated',
  'GET /v1/platform/me': 'platform',
  'GET /v1/platform/school-verification-requests': 'platform',
  'GET /v1/platform/school-verification-requests/:requestId': 'platform',
  'POST /v1/platform/school-verification-requests/:requestId/approve': 'platform',
  'POST /v1/platform/school-verification-requests/:requestId/reject': 'platform',
  'POST /v1/platform/schools': 'platform',
  'POST /v1/me/deletion-request': 'authenticated',
  // No account lookup: the same 202 for any contact (account-deletion.int-spec.ts).
  'POST /v1/account-deletion-requests': 'public',
  'GET /v1/platform/account-deletion-requests': 'platform',
  'POST /v1/platform/account-deletion-requests/:requestId/complete': 'platform',
};

/**
 * Global read-only reference tables: no school_id, readable by everyone, written only by the owner
 * role out of band. RLS stays on (SELECT-only policy for the app role) as defense in depth.
 * Checked below: RLS on, no school_id column, and the app role may SELECT and nothing else.
 * Adding one here is a security review decision.
 */
const GLOBAL_REFERENCE_TABLES = ['school_directory', 'curriculum_textbooks', 'curriculum_chapters'];

// Routes are discovered at collection time so each one gets its own named tests.
const prisma: PrismaClient = appPrisma(2);
const app: NestExpressApplication = await createTestApp(prisma);
const routes = servedRoutes(app);
const schoolRoutes = routes.filter(isSchoolRoute);
const authenticatedRoutes = routes.filter((r) => NON_SCHOOL_ROUTES[label(r)] === 'authenticated');
const platformRoutes = routes.filter((r) => NON_SCHOOL_ROUTES[label(r)] === 'platform');
// Filled in beforeAll, once the users exist: every token is on a real, live session.
const auth: Record<string, string> = {};
let owner: pg.Client;

function label(r: ServedRoute) {
  return `${r.method} ${r.path}`;
}
const count = (sql: string) => `SELECT count(*)::int AS n FROM ${sql}`;

function call(route: ServedRoute, schoolId: string, userId?: string) {
  const path = route.path.replace(':schoolId', schoolId).replace(/:[A-Za-z]+/g, SOME_ID);
  const method = route.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
  let req = request(app.getHttpServer())[method](path);
  if (userId) {
    req = req.set('Authorization', auth[userId]!);
  }
  return ['post', 'put', 'patch'].includes(method) ? req.send({}) : req;
}

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  const everyRole = (schoolId: string, userId: string) =>
    Object.values(Role)
      .map((role) => `(gen_random_uuid(), '${schoolId}', '${userId}', '${role}', 'active', now())`)
      .join(',\n');
  await owner.query(`
    INSERT INTO schools (id, name, code, updated_at) VALUES
      ('${SCHOOL_A}', 'School A', 'sch9001', now()),
      ('${SCHOOL_B}', 'School B', 'sch9002', now());
    INSERT INTO users (id, full_name, updated_at) VALUES
      ('${ADMIN_A}', 'Admin A', now()),
      ('${ADMIN_B}', 'Admin B', now()),
      ('${VERIFIER}', 'Verifier', now()),
      ('${SUPER_ADMIN}', 'Super Admin', now());
    INSERT INTO platform_staff (user_id, role, updated_at) VALUES
      ('${VERIFIER}', 'verifier', now()),
      ('${SUPER_ADMIN}', 'super_admin', now());
    INSERT INTO account_deletion_requests (id, user_id, source, contact) VALUES
      (gen_random_uuid(), '${ADMIN_A}', 'app', NULL),
      (gen_random_uuid(), NULL, 'web', 'someone@example.com');
    INSERT INTO school_verification_requests
      (id, principal_user_id, school_id, principal_name, status, decided_by_user_id, decided_at,
       updated_at) VALUES
      (gen_random_uuid(), '${ADMIN_A}', '${SCHOOL_A}', 'Admin A', 'approved', '${VERIFIER}', now(), now()),
      (gen_random_uuid(), '${ADMIN_B}', '${SCHOOL_B}', 'Admin B', 'approved', '${VERIFIER}', now(), now());
    INSERT INTO otp_challenges (id, purpose, phone, code_hash, expires_at) VALUES
      (gen_random_uuid(), 'principal_login', '+919000000001', 'not-a-real-hash', now() + interval '5 minutes');
    INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
      ${everyRole(SCHOOL_A, ADMIN_A)},
      ${everyRole(SCHOOL_B, ADMIN_B)};
    INSERT INTO credentials (user_id, password_hash, password_changed_at, updated_at) VALUES
      ('${ADMIN_A}', 'not-a-real-hash-a', now(), now()),
      ('${ADMIN_B}', 'not-a-real-hash-b', now(), now());
    INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES
      (gen_random_uuid(), '${ADMIN_A}', 'hash-a', now() + interval '1 day'),
      (gen_random_uuid(), '${ADMIN_B}', 'hash-b', now() + interval '1 day');
    INSERT INTO audit_logs (id, school_id, actor_user_id, action) VALUES
      (gen_random_uuid(), '${SCHOOL_A}', '${ADMIN_A}', 'test.event'),
      (gen_random_uuid(), '${SCHOOL_B}', '${ADMIN_B}', 'test.event'),
      (gen_random_uuid(), NULL, '${ADMIN_A}', 'test.global_event');
    INSERT INTO school_directory (udise_code, name) VALUES ('TEST0000001', 'Directory School')
      ON CONFLICT DO NOTHING;
    INSERT INTO curriculum_textbooks (book_id, board_code, academic_year, curriculum_framework,
        stage, grade, streams, medium, subject_name, subject_name_original, subject_category,
        title, source_url, has_chapters) VALUES
      ('TEST0001', 'TEST', '2026-27', 'Test', 'Foundational', 1, '{General}', 'English', 'Test',
       'Test', 'Others', 'Isolation Textbook', 'https://example.test/TEST0001.pdf', true)
      ON CONFLICT DO NOTHING;
    INSERT INTO curriculum_chapters (id, book_id, sort_order, title) VALUES
      ('0192f0a4-0000-5000-8000-0000000000e1', 'TEST0001', 1, 'Isolation Chapter')
      ON CONFLICT DO NOTHING;
  `);
  // School setup, staff and students: one complete set of rows per school.
  for (const [school, admin, n] of [
    [SCHOOL_A, ADMIN_A, '9001'],
    [SCHOOL_B, ADMIN_B, '9002'],
  ] as const) {
    const ids = {
      year: crypto.randomUUID(),
      cls: crypto.randomUUID(),
      section: crypto.randomUUID(),
      subject: crypto.randomUUID(),
      register: crypto.randomUUID(),
      notice: crypto.randomUUID(),
      designation: crypto.randomUUID(),
      staffUser: crypto.randomUUID(),
      teacherUser: crypto.randomUUID(),
      teacher: crypto.randomUUID(),
      studentUser: crypto.randomUUID(),
      student: crypto.randomUUID(),
      medium: crypto.randomUUID(),
      syllabus: crypto.randomUUID(),
    };
    await owner.query(`
      INSERT INTO username_sequences (school_id, kind, next_value) VALUES ('${school}', 's', 2);
      INSERT INTO users (id, full_name, username, updated_at) VALUES
        ('${ids.staffUser}', 'Staff ${n}', 'sch${n}nts0001', now()),
        ('${ids.studentUser}', 'Student ${n}', 'sch${n}s0001', now());
      INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
        (gen_random_uuid(), '${school}', '${ids.staffUser}', 'non_teaching_staff', 'active', now()),
        (gen_random_uuid(), '${school}', '${ids.studentUser}', 'student', 'active', now());
      INSERT INTO credential_issuances (id, school_id, user_id, kind, issued_by) VALUES
        (gen_random_uuid(), '${school}', '${ids.studentUser}', 'initial', '${admin}');
      INSERT INTO academic_years (id, school_id, name, starts_on, ends_on, status, updated_at) VALUES
        ('${ids.year}', '${school}', '2026-27', '2026-04-01', '2027-03-31', 'active', now());
      INSERT INTO school_timings (id, school_id, academic_year_id, working_days, day_start, day_end,
          period_minutes, period_count, updated_at) VALUES
        (gen_random_uuid(), '${school}', '${ids.year}', '{1,2,3,4,5,6}', '08:00', '14:00', 45, 7, now());
      INSERT INTO classes (id, school_id, name, grade, updated_at) VALUES
        ('${ids.cls}', '${school}', 'Class 8', 8, now());
      INSERT INTO school_mediums (id, school_id, language_code, semi_english, updated_at) VALUES
        ('${ids.medium}', '${school}', 'marathi', true, now());
      INSERT INTO sections (id, school_id, academic_year_id, class_id, name, school_medium_id,
          updated_at) VALUES
        ('${ids.section}', '${school}', '${ids.year}', '${ids.cls}', 'A', '${ids.medium}', now());
      INSERT INTO subjects (id, school_id, name, code, updated_at) VALUES
        ('${ids.subject}', '${school}', 'Mathematics', 'MATH', now());
      INSERT INTO class_subjects (id, school_id, class_id, subject_id) VALUES
        (gen_random_uuid(), '${school}', '${ids.cls}', '${ids.subject}');
      INSERT INTO syllabi (id, school_id, academic_year_id, class_id, subject_id, school_medium_id,
          status, published_at, updated_at) VALUES
        ('${ids.syllabus}', '${school}', '${ids.year}', '${ids.cls}', '${ids.subject}',
         '${ids.medium}', 'published', now(), now());
      INSERT INTO syllabus_chapters (id, school_id, syllabus_id, sort_order, title, updated_at) VALUES
        (gen_random_uuid(), '${school}', '${ids.syllabus}', 1, 'Chapter ${n}', now());
      INSERT INTO staff_designations (id, school_id, name, updated_at) VALUES
        ('${ids.designation}', '${school}', 'Lab assistant', now());
      INSERT INTO staff (id, school_id, user_id, full_name, staff_type, designation_id, updated_at) VALUES
        (gen_random_uuid(), '${school}', '${ids.staffUser}', 'Staff ${n}', 'non_teaching',
         '${ids.designation}', now());
      INSERT INTO users (id, full_name, username, updated_at) VALUES
        ('${ids.teacherUser}', 'Teacher ${n}', 'sch${n}ts0001', now());
      INSERT INTO staff (id, school_id, user_id, full_name, staff_type, class_teacher_section_id, updated_at) VALUES
        ('${ids.teacher}', '${school}', '${ids.teacherUser}', 'Teacher ${n}', 'teaching', '${ids.section}', now());
      INSERT INTO staff_subjects (id, school_id, staff_id, subject_id) VALUES
        (gen_random_uuid(), '${school}', '${ids.teacher}', '${ids.subject}');
      INSERT INTO students (id, school_id, user_id, full_name, admission_number, updated_at) VALUES
        ('${ids.student}', '${school}', '${ids.studentUser}', 'Student ${n}', 'ADM-1', now());
      INSERT INTO student_enrollments (id, school_id, student_id, academic_year_id, section_id,
          roll_number, started_on, updated_at) VALUES
        (gen_random_uuid(), '${school}', '${ids.student}', '${ids.year}', '${ids.section}', 1,
         '2026-04-01', now());
      INSERT INTO approval_requests (id, school_id, type, title, payload, requested_by, requester_role,
          updated_at)
        SELECT gen_random_uuid(), '${school}', 'holiday', 'New holiday', '{"name":"Holi","from":"2027-03-22"}',
          m.id, 'non_teaching_staff', now()
        FROM school_memberships m WHERE m.school_id = '${school}' AND m.user_id = '${ids.staffUser}';
      INSERT INTO teacher_assignments (id, school_id, academic_year_id, staff_id, section_id, type,
          valid_from) VALUES
        (gen_random_uuid(), '${school}', '${ids.year}', '${ids.teacher}', '${ids.section}',
         'class_teacher', '2026-04-01');
      INSERT INTO user_permission_grants (id, school_id, user_id, permission_id, granted_by)
        SELECT gen_random_uuid(), '${school}', '${ids.staffUser}', p.id, '${admin}'
        FROM permissions p WHERE p.key = 'inventory.manage';
      INSERT INTO attendance_registers (id, school_id, section_id, date, kind, taken_by, updated_at)
        VALUES ('${ids.register}', '${school}', '${ids.section}', '2026-04-02', 'daily', '${ids.teacherUser}', now());
      INSERT INTO attendance_marks (id, school_id, register_id, student_id, status, updated_at) VALUES
        (gen_random_uuid(), '${school}', '${ids.register}', '${ids.student}', 'present', now());
      INSERT INTO notices (id, school_id, title, audience, publish_on, created_by, updated_at)
        VALUES ('${ids.notice}', '${school}', 'Sports day', 'sections', '2026-04-02', '${admin}', now());
      INSERT INTO notice_sections (id, school_id, notice_id, section_id)
        VALUES (gen_random_uuid(), '${school}', '${ids.notice}', '${ids.section}');
      INSERT INTO calendar_events (id, school_id, name, kind, starts_on, ends_on, updated_at)
        VALUES (gen_random_uuid(), '${school}', 'Holi', 'public_holiday', '2027-03-22', '2027-03-22', now());
      INSERT INTO timetable_config (id, school_id, periods, period_minutes, starts_at, updated_at)
        VALUES (gen_random_uuid(), '${school}', 7, 45, '08:00', now());
      INSERT INTO timetable_slots (id, school_id, section_id, day, period_no, staff_id, updated_at)
        VALUES (gen_random_uuid(), '${school}', '${ids.section}', 0, 1, '${ids.teacher}', now());
      INSERT INTO leave_requests (id, school_id, staff_id, leave_type, from_date, to_date, reason,
          created_by, updated_at)
        VALUES (gen_random_uuid(), '${school}', '${ids.teacher}', 'sick', '2027-03-01', '2027-03-01',
          'Fever', '${ids.teacherUser}', now());
      INSERT INTO substitutions (id, school_id, date, section_id, period_no, absent_staff_id,
          substitute_staff_id, created_by, updated_at)
        SELECT gen_random_uuid(), '${school}', '2027-03-01', '${ids.section}', 1, '${ids.teacher}',
          s.id, '${admin}', now()
        FROM staff s WHERE s.school_id = '${school}' AND s.user_id = '${ids.staffUser}';
      INSERT INTO notifications (id, school_id, user_id, kind, title)
        VALUES (gen_random_uuid(), '${school}', '${admin}', 'leave.requested', 'Leave');
      WITH e AS (
        INSERT INTO exams (id, school_id, academic_year_id, name, max_marks, pass_marks, updated_at)
          SELECT gen_random_uuid(), '${school}', academic_year_id, 'Unit Test 1', 50, 17, now()
          FROM sections WHERE id = '${ids.section}'
          RETURNING id
      ), m AS (
        INSERT INTO mark_sheets (id, school_id, exam_id, section_id, subject_id, updated_at)
          SELECT gen_random_uuid(), '${school}', e.id, '${ids.section}', s.id, now()
          FROM e, (SELECT id FROM subjects WHERE school_id = '${school}' LIMIT 1) s
          RETURNING id
      )
      INSERT INTO mark_entries (id, school_id, sheet_id, student_id, marks, updated_at)
        SELECT gen_random_uuid(), '${school}', m.id, st.id, 10, now()
        FROM m, (SELECT id FROM students WHERE school_id = '${school}' LIMIT 1) st;
      WITH h AS (
        INSERT INTO homework (id, school_id, section_id, subject_id, title, due_date, created_by,
            updated_at)
          SELECT gen_random_uuid(), '${school}', '${ids.section}', id, 'Exercise 1', '2027-03-01',
            '${admin}', now()
          FROM subjects WHERE school_id = '${school}' LIMIT 1
          RETURNING id
      )
      INSERT INTO homework_records (id, school_id, homework_id, student_id, done, updated_at)
        SELECT gen_random_uuid(), '${school}', h.id, st.id, true, now()
        FROM h, (SELECT id FROM students WHERE school_id = '${school}' LIMIT 1) st;
    `);
  }
  for (const userId of [ADMIN_A, ADMIN_B, VERIFIER, SUPER_ADMIN]) {
    auth[userId] = await bearer(app, userId);
  }
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  if (owner) {
    await truncateTenantData(owner);
    await owner.end();
  }
});

describe('route inventory', () => {
  it('finds the school routes (route discovery works)', () => {
    expect(schoolRoutes.map(label)).toEqual(
      expect.arrayContaining(['GET /v1/schools/:schoolId', 'GET /v1/schools/:schoolId/members']),
    );
  });

  it('serves no route outside /v1/schools/:schoolId except the allowlist', () => {
    const others = routes.filter((r) => !isSchoolRoute(r)).map(label);
    expect(others.sort()).toEqual(Object.keys(NON_SCHOOL_ROUTES).sort());
  });
});

describe.each(authenticatedRoutes.map((r) => [label(r), r] as const))(
  '%s (authenticated, outside schools)',
  (_name, route) => {
    it('returns 401 when signed out', async () => {
      await call(route, SCHOOL_A).expect(401);
    });
  },
);

describe.each(platformRoutes.map((r) => [label(r), r] as const))(
  '%s (platform)',
  (_name, route) => {
    it('returns 401 when signed out', async () => {
      await call(route, SCHOOL_A).expect(401);
    });

    it('returns 403 to a school member with every role', async () => {
      await call(route, SCHOOL_A, ADMIN_A).expect(403);
    });

    it('works for platform staff (positive control)', async () => {
      // A Super Admin holds every platform role; verifier-only refusals are tested per route.
      const res = await call(route, SCHOOL_A, SUPER_ADMIN);
      expect([401, 403]).not.toContain(res.status);
      expect(res.status).toBeLessThan(500);
    });
  },
);

describe.each(schoolRoutes.map((r) => [label(r), r] as const))('%s', (_name, route) => {
  it('returns 401 when signed out', async () => {
    await call(route, SCHOOL_A).expect(401);
  });

  it("returns 404 for another school's member, in both directions", async () => {
    await call(route, SCHOOL_B, ADMIN_A).expect(404);
    await call(route, SCHOOL_A, ADMIN_B).expect(404);
  });

  it('works for a member with every role in their own school (positive control)', async () => {
    const res = await call(route, SCHOOL_A, ADMIN_A);
    expect(res.status, 'denied: missing @RequirePermission() or no role grants it?').not.toBe(403);
    expect(res.status).not.toBe(401);
    expect(res.status).toBeLessThan(500);
    if (!/:(?!schoolId)/.test(route.path)) {
      expect(res.status).not.toBe(404); // only :schoolId in the path, so the resource exists
    }
  });
});

describe('database (RLS)', () => {
  let rlsTables: string[];
  let schoolIdTables: string[];

  // Partitions are reached only through their parent table (checked separately below).
  beforeAll(async () => {
    const rls = await owner.query<{ table: string }>(`
      SELECT relname AS table FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND c.relrowsecurity
        AND NOT c.relispartition
      ORDER BY 1`);
    rlsTables = rls.rows.map((r) => r.table);
    const cols = await owner.query<{ table: string }>(`
      SELECT DISTINCT c.relname AS table FROM pg_attribute a
      JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relispartition
        AND a.attname = 'school_id' AND NOT a.attisdropped`);
    schoolIdTables = cols.rows.map((r) => r.table);
  });

  it('has RLS on every table with a school_id column, and on schools and users', () => {
    const tenantTables = [...schoolIdTables, 'schools', 'users'];
    expect(tenantTables.filter((t) => !rlsTables.includes(t))).toEqual([]);
  });

  it('every partition has RLS and refuses the app role (rows only through the parent)', async () => {
    const { rows } = await owner.query<{ table: string; rls: boolean; granted: boolean }>(`
      SELECT c.relname AS table, c.relrowsecurity AS rls,
        has_table_privilege('school_erp_app', c.oid, 'SELECT,INSERT,UPDATE,DELETE') AS granted
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND c.relispartition`);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((r) => !r.rls || r.granted)).toEqual([]);
  });

  it('audit_logs is append-only for the owner role too', async () => {
    await expect(owner.query(`UPDATE audit_logs SET action = 'x'`)).rejects.toThrow(/append-only/);
    await expect(owner.query('DELETE FROM audit_logs')).rejects.toThrow(/append-only/);
  });

  it('every RLS table has fixture rows here, so the checks below mean something', async () => {
    for (const table of rlsTables) {
      const { rows } = await owner.query<{ n: number }>(count(`"${table}"`));
      expect(rows[0]?.n, `add fixture rows for ${table} in this file`).toBeGreaterThan(0);
    }
  });

  it('global reference tables: RLS on, no school_id, app role may SELECT and nothing else', async () => {
    for (const table of GLOBAL_REFERENCE_TABLES) {
      expect(rlsTables, table).toContain(table);
      expect(schoolIdTables, table).not.toContain(table);
      const { rows } = await owner.query<{ select: boolean; write: boolean }>(
        `SELECT has_table_privilege('school_erp_app', $1, 'SELECT') AS select,
           has_table_privilege('school_erp_app', $1, 'INSERT,UPDATE,DELETE,TRUNCATE') AS write`,
        [`public."${table}"`],
      );
      expect(rows[0], table).toEqual({ select: true, write: false });
      const read = await prisma.$queryRawUnsafe<{ n: number }[]>(count(`"${table}"`));
      expect(read[0]?.n, table).toBeGreaterThan(0);
    }
  });

  it('every RLS table returns no rows to a raw query without context', async () => {
    for (const table of rlsTables.filter((t) => !GLOBAL_REFERENCE_TABLES.includes(t))) {
      const { rows: grant } = await owner.query<{ ok: boolean }>(
        `SELECT has_table_privilege('school_erp_app', $1, 'SELECT') AS ok`,
        [`public."${table}"`],
      );
      if (!grant[0]?.ok) {
        // Tables reached only through SECURITY DEFINER functions: the app role is refused outright.
        await expect(prisma.$queryRawUnsafe(count(`"${table}"`)), table).rejects.toThrow(
          /permission denied/,
        );
        continue;
      }
      const rows = await prisma.$queryRawUnsafe<{ n: number }[]>(count(`"${table}"`));
      expect(rows[0]?.n, table).toBe(0);
    }
  });

  it("every RLS table hides the other school's rows inside a school context", async () => {
    const checks = [
      ...schoolIdTables.map((t) => count(`"${t}" WHERE school_id = $1::uuid`)),
      count('schools WHERE id = $1::uuid'),
      count(`users u WHERE EXISTS (
        SELECT 1 FROM school_memberships m WHERE m.user_id = u.id AND m.school_id = $1::uuid)`),
    ];
    for (const sql of checks) {
      const [own, other] = await withSchoolContext(prisma, SCHOOL_A, async (tx) => [
        (await tx.$queryRawUnsafe<{ n: number }[]>(sql, SCHOOL_A))[0]?.n,
        (await tx.$queryRawUnsafe<{ n: number }[]>(sql, SCHOOL_B))[0]?.n,
      ]);
      expect(own, `own rows visible: ${sql}`).toBeGreaterThan(0);
      expect(other, `other school leaks: ${sql}`).toBe(0);
    }
  });
});
