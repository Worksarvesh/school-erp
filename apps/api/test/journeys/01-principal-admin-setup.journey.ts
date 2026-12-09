/**
 * Journey 1 (target behaviour, Track A): the Principal adds an Admin, who is a member of the
 * Principal's main school (no workspace school; username from the main school's code), signs in,
 * sees no setup wizard because the school already has a year and classes, and sends setup changes
 * that the Principal or the Vice Principal approve in the same school; one is rejected.
 */
import { buildWorld, firstSignIn, ok, SCHOOL, SCHOOL_CODE, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
let adminUser: string;
let adminToken: string;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

/** Sends a setup_change as the new Admin; returns the request id. */
async function requestChange(payload: object) {
  const res = await ok<{ request: { id: string }; applied: boolean }>(
    w.as('admin2').post('/approvals', { type: 'setup_change', title: 'Setup', payload }),
    201,
  );
  expect(res.applied).toBe(false);
  return res.request.id;
}
const approve = async (who: string, requestId: string) =>
  (await ok<{ appliedRef: string }>(w.as(who).post(`/approvals/${requestId}/approve`), 200))
    .appliedRef;

journey('1 principal adds admin -> sign-in -> no wizard -> setup approvals', (step) => {
  let credentials: { username: string; temporaryPassword: string };
  let mediumId: string;

  step('Principal adds an Admin in the main school (depends on Track A)', async () => {
    const res = await ok<{
      schoolId: string;
      staff: { id: string };
      credentials: typeof credentials;
    }>(w.as('principal').post('/staff', { fullName: 'Anita Pawar', staffType: 'admin' }), 201);
    credentials = res.credentials;
    expect(res.schoolId).toBe(SCHOOL);
    expect(credentials.username.toLowerCase().startsWith(`${SCHOOL_CODE}a`)).toBe(true);
    adminUser = (
      await w.q<{ user_id: string }>(`SELECT user_id FROM staff WHERE id = $1`, [res.staff.id])
    )[0]!.user_id;
  });

  step('Admin signs in with the temporary password and sets their own', async () => {
    const again = await firstSignIn(w, credentials, 'Admin-pass-2026');
    adminToken = `Bearer ${again.accessToken}`;
    w.auth.admin2 = adminToken;
  });

  step(
    'Admin’s /me lists the main school as Admin, and no workspace (depends on Track A)',
    async () => {
      const me = await ok<{
        schools: { schoolId: string; roles: string[]; parentSchoolId: string | null }[];
      }>(w.http().get('/v1/me').set('Authorization', adminToken), 200);
      expect(me.schools.map((s) => s.schoolId)).toEqual([SCHOOL]);
      expect(me.schools[0]!.roles).toContain('school_admin');
      expect(me.schools[0]!.parentSchoolId).toBeNull();
    },
  );

  step(
    'no setup wizard: the set-up school already has a year and classes (depends on Track A)',
    async () => {
      // staff-web shows the wizard only while the school has no academic year or no classes.
      const years = await ok<{ items: unknown[] }>(w.as('admin2').get('/academic-years'), 200);
      const classes = await ok<{ items: unknown[] }>(w.as('admin2').get('/classes'), 200);
      expect(years.items.length).toBeGreaterThan(0);
      expect(classes.items.length).toBeGreaterThan(0);
    },
  );

  step('Admin cannot change setup directly', async () => {
    await ok(w.as('admin2').post('/subjects', { name: 'Drawing', code: 'DRAW' }), 403);
  });

  step('class with sections: requested by Admin, approved by the Vice Principal', async () => {
    const id = await requestChange({
      change: 'classes.bulk',
      academicYearId: w.ids.year,
      classes: [{ name: 'Class 9', grade: 9 }],
      sectionNames: ['A'],
    });
    expect(
      await w.q(`SELECT 1 FROM classes WHERE school_id = $1 AND name = 'Class 9'`, [SCHOOL]),
    ).toHaveLength(0);
    await approve('vp', id);
    expect(
      await w.q(`SELECT 1 FROM classes WHERE school_id = $1 AND name = 'Class 9'`, [SCHOOL]),
    ).toHaveLength(1);
  });

  step('section: requested by Admin, approved by the Principal', async () => {
    const id = await requestChange({
      change: 'section.create',
      academicYearId: w.ids.year,
      classId: w.ids.class8,
      name: 'C',
    });
    const sectionId = await approve('principal', id);
    expect(await w.q(`SELECT name FROM sections WHERE id = $1`, [sectionId])).toEqual([
      { name: 'C' },
    ]);
  });

  step('subject: requested by Admin, approved by the Vice Principal', async () => {
    const id = await requestChange({ change: 'subject.create', name: 'Art', code: 'ART' });
    await approve('vp', id);
    expect(
      await w.q(`SELECT 1 FROM subjects WHERE school_id = $1 AND code = 'ART'`, [SCHOOL]),
    ).toHaveLength(1);
  });

  step('one request rejected by the Vice Principal changes nothing', async () => {
    const id = await requestChange({ change: 'subject.create', name: 'Drama', code: 'DRAMA' });
    await ok(w.as('vp').post(`/approvals/${id}/reject`, { reason: 'Not this year' }), 200);
    expect(
      await w.q(`SELECT 1 FROM subjects WHERE school_id = $1 AND code = 'DRAMA'`, [SCHOOL]),
    ).toHaveLength(0);
    const mine = await ok<{ status: string }>(w.as('admin2').get(`/approvals/${id}`), 200);
    expect(JSON.stringify(mine)).toContain('rejected');
  });

  step('syllabus: Admin drafts, asks to publish, the Principal approves', async () => {
    mediumId = (
      await ok<{ id: string }>(w.as('principal').post('/mediums', { languageCode: 'marathi' }), 201)
    ).id;
    const draft = await ok<{ id: string }>(
      w.as('admin2').post('/syllabi', {
        academicYearId: w.ids.year,
        classId: w.ids.class8,
        subjectId: w.ids.math,
        schoolMediumId: mediumId,
      }),
      201,
    );
    await ok(w.as('admin2').post(`/syllabi/${draft.id}/chapters`, { title: 'Numbers' }), 201);
    await ok(w.as('admin2').post(`/syllabi/${draft.id}/publish`), 403);
    const id = await requestChange({ change: 'syllabus.publish', syllabusId: draft.id });
    await approve('principal', id);
    const after = await ok<{ status: string }>(w.as('admin2').get(`/syllabi/${draft.id}`), 200);
    expect(after.status).toBe('published');
  });

  step('every decision is audited with the Admin as requester', async () => {
    const rows = await w.q<{ action: string }>(
      `SELECT action FROM audit_logs WHERE school_id = $1 AND actor_user_id = $2 AND action = 'approvals.created'`,
      [SCHOOL, adminUser],
    );
    expect(rows.length).toBeGreaterThanOrEqual(5);
  });
});
