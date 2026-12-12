/**
 * Journey 2: staff creation. The Principal adds a teacher directly; the Admin asks for a teacher
 * and a non-teaching staff member through approvals (VP / Principal approve), gets their sign-in
 * details when sending, and they can sign in after approval; then teacher assignments are made.
 */
import { buildWorld, firstSignIn, ok, SCHOOL, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

const staffIdOf = async (fullName: string) =>
  (
    await w.q<{ id: string }>(`SELECT id FROM staff WHERE school_id = $1 AND full_name = $2`, [
      SCHOOL,
      fullName,
    ])
  )[0]?.id;

journey('2 staff creation -> teacher assignment', (step) => {
  let teacherReq: string;
  let ntsReq: string;
  let newTeacher: string;

  step('the Principal adds a teacher directly and gets sign-in details', async () => {
    const res = await ok<{
      staff: { id: string };
      credentials: { username: string; temporaryPassword: string };
    }>(
      w.as('principal').post('/staff', {
        fullName: 'Direct Teacher',
        staffType: 'teaching',
        subjectIds: [w.ids.math],
      }),
      201,
    );
    expect(res.credentials.username).toMatch(/^SCH\d{4}TS\d{4}$/);
    await firstSignIn(w, res.credentials, 'Teacher-pass-2026');
  });

  let teacherCreds: { username: string; temporaryPassword: string };
  let ntsCreds: { username: string; temporaryPassword: string };
  step(
    'the Admin asks to add a teacher; gets the login now, no staff record before approval',
    async () => {
      const res = await ok<{
        request: { id: string };
        applied: boolean;
        credentials: { username: string; temporaryPassword: string };
      }>(
        w.as('admin').post('/approvals', {
          type: 'teacher_addition',
          title: 'Add Teacher',
          payload: { fullName: 'Asha Patil', staffType: 'teaching', subjectIds: [w.ids.science] },
        }),
        201,
      );
      expect(res.applied).toBe(false);
      teacherReq = res.request.id;
      teacherCreds = res.credentials;
      expect(await staffIdOf('Asha Patil')).toBeUndefined();
    },
  );

  step(
    'the Vice Principal approves; the teacher signs in with the login given earlier',
    async () => {
      await ok(w.as('vp').post(`/approvals/${teacherReq}/approve`), 200);
      newTeacher = (await staffIdOf('Asha Patil'))!;
      expect(newTeacher).toBeDefined();
      await firstSignIn(w, teacherCreds, 'Asha-pass-2026');
      await ok(w.as('admin').post(`/approvals/${teacherReq}/credentials`), 409);
    },
  );

  step(
    'the Admin asks to add non-teaching staff; the Principal approves; they sign in',
    async () => {
      const res = await ok<{
        request: { id: string };
        credentials: { username: string; temporaryPassword: string };
      }>(
        w.as('admin').post('/approvals', {
          type: 'non_teaching_staff_addition',
          title: 'Add Non-Teaching Staff',
          payload: {
            fullName: 'Vijay More',
            staffType: 'non_teaching',
            designationId: w.ids.designation,
          },
        }),
        201,
      );
      ntsReq = res.request.id;
      ntsCreds = res.credentials;
      await ok(w.as('principal').post(`/approvals/${ntsReq}/approve`), 200);
      expect(await staffIdOf('Vijay More')).toBeDefined();
      const details = ntsCreds;
      expect(details.username).toMatch(/^SCH\d{4}NTS\d{4}$/);
      await firstSignIn(w, details, 'Vijay-pass-2026');
    },
  );

  step('a teacher cannot add staff or approve requests', async () => {
    await ok(w.as('t1').post('/staff', { fullName: 'X', staffType: 'teaching' }), 403);
    await ok(w.as('t1').post(`/approvals/${ntsReq}/approve`), 403);
  });

  step(
    'class-teacher assignment: Admin asks, VP approves, it shows in teacher-assignments',
    async () => {
      const res = await ok<{ request: { id: string }; applied: boolean }>(
        w.as('admin').post('/approvals', {
          type: 'teacher_assignment_change',
          title: 'Teacher assignment change',
          payload: {
            action: 'assign',
            role: 'class_teacher',
            staffId: newTeacher,
            sectionId: w.ids.s8B,
          },
        }),
        201,
      );
      expect(res.applied).toBe(false);
      await ok(w.as('vp').post(`/approvals/${res.request.id}/approve`), 200);
      const list = await ok<{ items: { type: string; section: { id: string } }[] }>(
        w.as('admin').get(`/teacher-assignments?staffId=${newTeacher}`),
        200,
      );
      expect(list.items).toEqual([expect.objectContaining({ type: 'class_teacher' })]);
    },
  );

  step('subject-teacher assignment by the Principal applies at once', async () => {
    const res = await ok<{ applied: boolean }>(
      w.as('principal').post('/approvals', {
        type: 'teacher_assignment_change',
        title: 'Teacher assignment change',
        payload: {
          action: 'assign',
          role: 'subject_teacher',
          staffId: newTeacher,
          sectionId: w.ids.s8A,
          subjectId: w.ids.science,
        },
      }),
      201,
    );
    expect(res.applied).toBe(true);
    const list = await ok<{ items: { type: string }[] }>(
      w.as('vp').get(`/teacher-assignments?staffId=${newTeacher}`),
      200,
    );
    expect(list.items.map((i) => i.type).sort()).toEqual(['class_teacher', 'subject_teacher']);
  });
});
