/**
 * Journey 9 (Round 1, track B): sign-in details and what survives a sign-out.
 * Bugs 6 and 7: every account an Admin asks for (staff, one student, a whole class one by one) comes
 * with a username and temporary password that only the requester can fetch, once, after approval;
 * the Principal gets them in the same response when adding directly. Bug 8: the requester sees the
 * decision by asking again (the app polls /approvals/mine). Bug 11: an Admin's setup requests are
 * still there after signing out and in again, pending (still waiting) and approved (applied).
 */
import { buildWorld, firstSignIn, ok, SCHOOL, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

interface Req {
  id: string;
  status: string;
  rejectReason?: string;
  credentialsPending: boolean;
  payload: Record<string, unknown>;
}
type Creds = { username: string; temporaryPassword: string };

const mine = async (who: string, school?: string) =>
  (await ok<{ items: Req[] }>(w.as(who, school).get('/approvals/mine'), 200)).items;
const admission = (name: string, n: number, sectionId: string) =>
  w.as('admin').post('/approvals', {
    type: 'student_admission',
    title: 'Student admission',
    payload: { fullName: name, admissionNumber: `R1-${n}`, sectionId, rollNumber: 50 + n },
  });

journey('9a accounts: sign-in details for staff and students (bugs 6, 7, 8)', (step) => {
  let teacherReq: string;
  const classReqs: string[] = [];

  step('Admin asks for a teacher: pending, nothing to collect yet', async () => {
    const res = await ok<{ request: Req; applied: boolean }>(
      w.as('admin').post('/approvals', {
        type: 'teacher_addition',
        title: 'Teacher addition',
        payload: { fullName: 'Pooja Rane', staffType: 'teaching', subjectIds: [w.ids.math] },
      }),
      201,
    );
    expect(res.applied).toBe(false);
    teacherReq = res.request.id;
    const [it] = await mine('admin');
    expect(it).toMatchObject({ id: teacherReq, status: 'pending', credentialsPending: false });
    await ok(w.as('admin').post(`/approvals/${teacherReq}/credentials`), 409);
  });

  step('after approval the Admin sees "Approved" and that details are waiting', async () => {
    await ok(w.as('principal').post(`/approvals/${teacherReq}/approve`), 200);
    const it = (await mine('admin')).find((r) => r.id === teacherReq)!;
    expect(it).toMatchObject({ status: 'approved', credentialsPending: true });
    // The approver cannot take the details; only the requester can.
    await ok(w.as('principal').post(`/approvals/${teacherReq}/credentials`), 403);
    const body = await ok<{ credentials: Creds }>(
      w.as('admin').post(`/approvals/${teacherReq}/credentials`),
      200,
    );
    expect(body.credentials.username).toMatch(/^SCH\d{4}TS\d{4}$/);
    expect(body.credentials.temporaryPassword.length).toBeGreaterThanOrEqual(6);
    await firstSignIn(w, body.credentials, 'Pooja-pass-2026');
    const after = (await mine('admin')).find((r) => r.id === teacherReq)!;
    expect(after.credentialsPending).toBe(false);
    await ok(w.as('admin').post(`/approvals/${teacherReq}/credentials`), 409);
  });

  step('Admin adds one student: username and password after approval', async () => {
    const res = await ok<{ request: Req }>(admission('Single Student', 1, w.ids.s8A), 201);
    await ok(w.as('vp').post(`/approvals/${res.request.id}/approve`), 200);
    const body = await ok<{ credentials: Creds }>(
      w.as('admin').post(`/approvals/${res.request.id}/credentials`),
      200,
    );
    expect(body.credentials.username).toMatch(/^SCH\d{4}S\d{4}$/);
    await firstSignIn(w, body.credentials, 'Single-pass-2026');
  });

  step('class-wise add: every student of the class gets their own details', async () => {
    for (const n of [2, 3, 4]) {
      const res = await ok<{ request: Req }>(admission(`Class Student ${n}`, n, w.ids.s8B), 201);
      classReqs.push(res.request.id);
    }
    expect((await mine('admin')).filter((r) => r.status === 'pending')).toHaveLength(3);
    for (const id of classReqs) await ok(w.as('principal').post(`/approvals/${id}/approve`), 200);
    const seen = new Set<string>();
    for (const id of classReqs) {
      const { credentials } = await ok<{ credentials: Creds }>(
        w.as('admin').post(`/approvals/${id}/credentials`),
        200,
      );
      expect(credentials.username).toMatch(/^SCH\d{4}S\d{4}$/);
      seen.add(credentials.username);
      await firstSignIn(w, credentials, `Class-pass-${seen.size}-2026`);
    }
    expect(seen.size).toBe(3);
  });

  step('a rejected request shows why and never gives sign-in details', async () => {
    const res = await ok<{ request: Req }>(admission('Refused Student', 9, w.ids.s8A), 201);
    await ok(
      w.as('vp').post(`/approvals/${res.request.id}/reject`, { reason: 'Seat is full' }),
      200,
    );
    const it = (await mine('admin')).find((r) => r.id === res.request.id)!;
    expect(it).toMatchObject({
      status: 'rejected',
      rejectReason: 'Seat is full',
      credentialsPending: false,
    });
    await ok(w.as('admin').post(`/approvals/${res.request.id}/credentials`), 409);
  });

  step('the Principal gets details at once: direct student, staff, Admin and VP', async () => {
    const direct = await ok<{ credentials: Creds; request: Req; applied: boolean }>(
      admission('Direct Student', 20, w.ids.s8A).set('Authorization', w.auth.principal!),
      201,
    );
    // (the request above went to the Admin's school route with the Principal's token)
    expect(direct.applied).toBe(true);
    expect(direct.credentials.username).toMatch(/^SCH\d{4}S\d{4}$/);
    expect(direct.request.credentialsPending).toBe(false);
    await firstSignIn(w, direct.credentials, 'Direct-pass-2026');

    const one = await ok<{ credentials: Creds }>(
      w.as('principal').post('/students', {
        fullName: 'Principal Student',
        admissionNumber: 'R1-21',
        sectionId: w.ids.s8A,
        rollNumber: 71,
      }),
      201,
    );
    expect(one.credentials.username).toMatch(/^SCH\d{4}S\d{4}$/);
    for (const [staffType, re] of [
      ['teaching', /TS\d{4}$/],
      ['non_teaching', /NTS\d{4}$/],
      ['admin', /A\d{4}$/],
      ['vice_principal', /VP\d{4,6}$/],
    ] as const) {
      const res = await ok<{ credentials: Creds }>(
        w.as('principal').post('/staff', {
          fullName: `Direct ${staffType}`,
          staffType,
          ...(staffType === 'non_teaching' && { designationId: w.ids.designation }),
        }),
        201,
      );
      expect(res.credentials.username.toUpperCase()).toMatch(re);
      expect(res.credentials.temporaryPassword.length).toBeGreaterThanOrEqual(6);
    }
  });
});

journey('9b setup survives sign-out (bug 11)', (step) => {
  const C = '0192f0d0-0000-7000-8000-00000000000c';
  const yearName = '2026-27';
  let adminC: string;
  let yearReq: string;
  let classReq: string;

  step('a school with a Principal and an Admin, nothing set up yet', async () => {
    const P = '0192f0d0-0000-7000-8000-0000000000c1';
    adminC = '0192f0d0-0000-7000-8000-0000000000c2';
    await w.q(
      `INSERT INTO schools (id, name, code, updated_at) VALUES ($1, 'Fresh School', 'sch9803', now())`,
      [C],
    );
    await w.q(
      `INSERT INTO users (id, full_name, updated_at) VALUES ($1, 'Fresh Principal', now()), ($2, 'Fresh Admin', now())`,
      [P, adminC],
    );
    await w.q(
      `INSERT INTO school_memberships (id, school_id, user_id, role, status, updated_at) VALUES
       (gen_random_uuid(), $1, $2, 'principal', 'active', now()),
       (gen_random_uuid(), $1, $3, 'school_admin', 'active', now())`,
      [C, P, adminC],
    );
    await w.signIn('principalC', P);
    await w.signIn('adminC', adminC);
    const st = await ok<{ pending: boolean }>(w.as('adminC', C).get('/setup-status'), 200);
    expect(st.pending).toBe(true);
  });

  step('Admin sends the year and a class with sections: both pending', async () => {
    const year = await ok<{ request: Req; applied: boolean }>(
      w.as('adminC', C).post('/approvals', {
        type: 'academic_year',
        title: 'Academic year',
        payload: { name: yearName, startsOn: '2026-04-01', endsOn: '2027-03-31', status: 'active' },
      }),
      201,
    );
    expect(year.applied).toBe(false);
    yearReq = year.request.id;
    // The year must exist before a class can be requested against it: the Principal decides it.
    await ok(w.as('principalC', C).post(`/approvals/${yearReq}/approve`), 200);
    const yearId = (
      await ok<{ items: { id: string }[] }>(w.as('adminC', C).get('/academic-years'), 200)
    ).items[0]!.id;
    const cls = await ok<{ request: Req }>(
      w.as('adminC', C).post('/approvals', {
        type: 'setup_change',
        title: 'New class: Class 5',
        payload: {
          change: 'classes.bulk',
          academicYearId: yearId,
          classes: [{ name: 'Class 5', grade: 5 }],
          sectionNames: ['A', 'B'],
        },
      }),
      201,
    );
    classReq = cls.request.id;
  });

  step(
    '(a) after signing out and in, the pending request is still there, not applied',
    async () => {
      await w.signIn('adminC', adminC); // a fresh sign-in: new token
      const pending = (await mine('adminC', C)).filter((r) => r.status === 'pending');
      expect(pending.map((r) => r.id)).toEqual([classReq]);
      expect(pending[0]!.payload).toMatchObject({
        change: 'classes.bulk',
        classes: [{ name: 'Class 5', grade: 5 }],
        sectionNames: ['A', 'B'],
      });
      const st = await ok<{ pending: boolean; classes: number }>(
        w.as('adminC', C).get('/setup-status'),
        200,
      );
      expect(st).toMatchObject({ pending: true, classes: 0 });
    },
  );

  step('(b) after the Principal approves, signing in again shows the classes', async () => {
    await ok(w.as('principalC', C).post(`/approvals/${classReq}/approve`), 200);
    await w.signIn('adminC', adminC);
    const it = (await mine('adminC', C)).find((r) => r.id === classReq)!;
    expect(it.status).toBe('approved');
    const years = await ok<{ items: { name: string }[] }>(
      w.as('adminC', C).get('/academic-years'),
      200,
    );
    expect(years.items.map((y) => y.name)).toEqual([yearName]);
    const classes = await ok<{ items: { name: string }[] }>(w.as('adminC', C).get('/classes'), 200);
    expect(classes.items.map((c) => c.name)).toEqual(['Class 5']);
    const sections = await ok<{ items: { name: string }[] }>(
      w.as('adminC', C).get('/sections'),
      200,
    );
    expect(sections.items.map((s) => s.name).sort()).toEqual(['A', 'B']);
    const st = await ok<{ pending: boolean }>(w.as('adminC', C).get('/setup-status'), 200);
    expect(st.pending).toBe(false);
  });

  step('the main school data is untouched', async () => {
    const rows = await w.q(`SELECT 1 FROM classes WHERE school_id = $1`, [SCHOOL]);
    expect(rows.length).toBeGreaterThan(0);
  });
});
