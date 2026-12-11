/**
 * Journey 8 (target behaviour, Track B): a student signs in and reads only their own data through
 * the student routes (attendance, notices, homework, timetable, published results), never another
 * section's or another school's.
 */
import { buildWorld, day, ok, OTHER, TODAY, type World } from './support/world.js';

// Track B student read routes (school-scoped, under /v1/schools/:schoolId). Adjust at integration.
const STUDENT_ROUTES = {
  // GET /attendance/my returns the whole year so far with monthly and overall percentages.
  attendanceMonth: (_month: string) => '/attendance/my',
  notices: '/notices',
  homework: '/homework/mine',
  timetable: '/timetable/mine',
  results: '/exams/my-results',
  publishResults: (examId: string) => `/exams/${examId}/publish-results`,
};

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

const s1 = () => w.as('student');

// The Track B reads are independent of each other: plain `it`, so each one reports on its own.
describe('8 student sees own data only', () => {
  const step = it;
  step('the student signs in with their username and reads their own record', async () => {
    const cred = w.credentials.s1!;
    const login = await ok<{ accessToken: string }>(
      w
        .http()
        .post('/v1/auth/login')
        .send({ identifier: cred.username, password: cred.temporaryPassword }),
      200,
    );
    w.auth.student = `Bearer ${login.accessToken}`;
    const me = await ok<{ student: { id: string } }>(s1().get('/v1/me/student'), 200);
    expect(me.student.id).toBe(w.ids.student.s1);
    expect(JSON.stringify(me)).toContain(w.ids.s8A);
  });

  step('staff data and other sections are refused', async () => {
    await ok(s1().get('/students'), 403);
    await ok(s1().get(`/attendance/registers?sectionId=${w.ids.s8B}&date=${TODAY}`), 403);
    await ok(s1().get(`/attendance/month?sectionId=${w.ids.s8A}&month=${TODAY.slice(0, 7)}`), 403);
    await ok(s1().get('/homework'), 403);
  });

  step('another school is not found', async () => {
    await ok(w.as('student', OTHER).get('/notices'), 404);
    await ok(w.as('student', OTHER).get(STUDENT_ROUTES.homework), 404);
  });

  step('notices: the school’s and their own section’s, not another section’s', async () => {
    await ok(w.as('principal').post('/notices', { title: 'For all', audience: 'all' }), 201);
    await ok(
      w
        .as('admin')
        .post('/notices', { title: 'For 8A', audience: 'sections', sectionIds: [w.ids.s8A] }),
      201,
    );
    await ok(
      w
        .as('admin')
        .post('/notices', { title: 'For 8B', audience: 'sections', sectionIds: [w.ids.s8B] }),
      201,
    );
    await ok(w.as('admin').post('/notices', { title: 'For staff', audience: 'staff' }), 201);
    const res = await ok<{ items: { title: string }[] }>(s1().get(STUDENT_ROUTES.notices), 200);
    expect(res.items.map((n) => n.title).sort()).toEqual(['For 8A', 'For all']);
  });

  step('homework: their own section’s only', async () => {
    await ok(
      w.as('t1').post('/homework', {
        sectionId: w.ids.s8A,
        subjectId: w.ids.math,
        title: 'Maths 8A',
        dueDate: day(2),
      }),
      201,
    );
    await ok(
      w.as('t2').post('/homework', {
        sectionId: w.ids.s8B,
        subjectId: w.ids.science,
        title: 'Science 8B',
        dueDate: day(2),
      }),
      201,
    );
    const res = await ok<{ items: { title: string }[] }>(s1().get(STUDENT_ROUTES.homework), 200);
    expect(res.items.map((h) => h.title)).toEqual(['Maths 8A']);
  });

  step(
    'own attendance for the month with a percentage, nobody else’s (depends on Track B)',
    async () => {
      await ok(
        w.as('t1').put('/attendance/daily', {
          sectionId: w.ids.s8A,
          date: TODAY,
          marks: [
            { studentId: w.ids.student.s1, status: 'present' },
            { studentId: w.ids.student.s2, status: 'absent' },
          ],
        }),
        200,
      );
      const res = await ok(s1().get(STUDENT_ROUTES.attendanceMonth(TODAY.slice(0, 7))), 200);
      const text = JSON.stringify(res);
      expect(text).toContain('present');
      expect(text).toMatch(/percent/i);
      expect(text).not.toContain(w.ids.student.s2);
      expect(text).not.toContain('Student 2');
    },
  );

  step('own section’s timetable only (depends on Track B)', async () => {
    const res = await ok(s1().get(STUDENT_ROUTES.timetable), 200);
    const text = JSON.stringify(res);
    expect(text).toContain('Mathematics');
    expect(text).not.toContain('Science');
    expect(text).not.toContain(w.ids.s8B);
  });

  step(
    'results: hidden until published; Admin asks, Principal approves; then own marks only',
    async () => {
      const examId = (
        await ok<{ id: string }>(
          w.as('admin').post('/exams', { name: 'Unit Test 1', maxMarks: 50, passMarks: 17 }),
          201,
        )
      ).id;
      await ok(
        w.as('t1').put('/marks/sheet', {
          examId,
          sectionId: w.ids.s8A,
          subjectId: w.ids.math,
          submit: true,
          entries: [
            { studentId: w.ids.student.s1, marks: 37, absent: false },
            { studentId: w.ids.student.s2, marks: 29, absent: false },
          ],
        }),
        200,
      );
      const res = await ok(s1().get(STUDENT_ROUTES.results), 200);
      const text = JSON.stringify(res);
      expect(text).not.toContain('Unit Test 1');
      expect(text).not.toContain('"marks":37');
      // The Admin cannot publish directly; it asks, and the Principal approves.
      await ok(w.as('admin').post(STUDENT_ROUTES.publishResults(examId)), 403);
      const req = await ok<{ request: { id: string } }>(
        w.as('admin').post('/approvals', {
          type: 'results_publication',
          title: 'Unit Test 1 results',
          payload: { examId },
        }),
        201,
      );
      const pending = JSON.stringify(await ok(s1().get(STUDENT_ROUTES.results), 200));
      expect(pending).not.toContain('Unit Test 1');
      await ok(w.as('principal').post(`/approvals/${req.request.id}/approve`), 200);
      const after = JSON.stringify(await ok(s1().get(STUDENT_ROUTES.results), 200));
      expect(after).toContain('Unit Test 1');
      expect(after).toContain('"marks":37');
      expect(after).not.toContain('"marks":29'); // match the key: ids and timestamps may contain these digits
    },
  );
});
