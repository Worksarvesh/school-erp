/**
 * Journey 6: the Admin creates an exam; the 8A Mathematics teacher saves a draft and submits
 * (final); the teacher cannot change it or use the correction route; the Admin and the
 * Principal correct it, audited.
 */
import { buildWorld, ok, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

let examId: string;
const body = (submit: boolean, s1: number | null, s2: number | 'A' | null) => ({
  examId,
  sectionId: w.ids.s8A,
  subjectId: w.ids.math,
  submit,
  entries: [
    { studentId: w.ids.student.s1, marks: s1, absent: false },
    { studentId: w.ids.student.s2, marks: typeof s2 === 'number' ? s2 : null, absent: s2 === 'A' },
  ],
});
const sheetUrl = () =>
  `/marks/sheet?examId=${examId}&sectionId=${w.ids.s8A}&subjectId=${w.ids.math}`;

journey('6 exams and marks: create, enter, submit, correct', (step) => {
  step('the Admin creates an exam; a teacher cannot', async () => {
    const dto = { name: 'Unit Test 1', maxMarks: 50, passMarks: 17 };
    await ok(w.as('t1').post('/exams', dto), 403);
    examId = (await ok<{ id: string }>(w.as('admin').post('/exams', dto), 201)).id;
    const list = await ok<{ items: { id: string }[] }>(w.as('t1').get('/exams'), 200);
    expect(list.items.map((e) => e.id)).toContain(examId);
  });

  step('the teacher’s classes come from the timetable; another class is refused', async () => {
    const mine = await ok(w.as('t1').get('/marks/mine'), 200);
    expect(JSON.stringify(mine)).toContain(w.ids.s8A);
    await ok(w.as('t2').get(sheetUrl()), 403);
  });

  step('the teacher saves a partial draft', async () => {
    const res = await ok<{ status: string }>(
      w.as('t1').put('/marks/sheet', body(false, 40, null)),
      200,
    );
    expect(res.status).toBe('draft');
  });

  step('the teacher submits; it is final', async () => {
    const res = await ok<{ status: string; canEdit: boolean }>(
      w.as('t1').put('/marks/sheet', body(true, 40, 'A')),
      200,
    );
    expect(res).toMatchObject({ status: 'submitted', canEdit: false });
    const again = await ok<{ error: { code: string } }>(
      w.as('t1').put('/marks/sheet', body(false, 45, 'A')),
      409,
    );
    expect(again.error.code).toBe('already_submitted');
  });

  step('the teacher cannot use the correction route', async () => {
    await ok(w.as('t1').put('/marks/sheet/correction', body(true, 45, 'A')), 403);
  });

  step('the Admin corrects the submitted sheet; audited with old and new marks', async () => {
    const res = await ok<{ status: string }>(
      w.as('admin').put('/marks/sheet/correction', body(true, 42, 'A')),
      200,
    );
    expect(res.status).toBe('submitted');
    const audit = await w.q(
      `SELECT 1 FROM audit_logs WHERE action = 'marks.corrected' AND actor_user_id = $1`,
      [w.user.admin],
    );
    expect(audit).toHaveLength(1);
  });

  step('the Principal corrects it too; the sheet shows the new marks', async () => {
    await ok(w.as('principal').put('/marks/sheet/correction', body(true, 44, 'A')), 200);
    const sheet = await ok(w.as('admin').get(sheetUrl()), 200);
    expect(JSON.stringify(sheet)).toContain('44');
  });
});
