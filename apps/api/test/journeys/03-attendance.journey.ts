/**
 * Journey 3: attendance. The class teacher marks today, edits it the same day and resets one
 * student; a past day is closed to the teacher; the Admin and the Principal correct it with a
 * reason, audited with old and new status.
 */
import { buildWorld, ok, PAST_DAY, TODAY, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

type Status = 'present' | 'absent';
const daily = (date: string, s1: Status, s2: Status, reason?: string) => ({
  sectionId: w.ids.s8A,
  date,
  marks: [
    { studentId: w.ids.student.s1, status: s1 },
    { studentId: w.ids.student.s2, status: s2 },
  ],
  ...(reason && { reason }),
});
/** studentId -> status on the daily sheet (null when unmarked). */
async function sheet(date: string) {
  const res = await ok<{
    daily: { marks?: { studentId: string; status: string | null }[] } | null;
    roster?: unknown;
  }>(w.as('admin').get(`/attendance/registers?sectionId=${w.ids.s8A}&date=${date}`), 200);
  const marks = res.daily?.marks ?? [];
  return Object.fromEntries(marks.map((m) => [m.studentId, m.status ?? null]));
}

journey('3 attendance: mark, edit, reset, corrections', (step) => {
  step('the class teacher sees 8A as theirs and marks today', async () => {
    const mine = await ok<{ items?: unknown[] }>(w.as('t1').get('/attendance/mine'), 200);
    expect(JSON.stringify(mine)).toContain(w.ids.s8A);
    await ok(w.as('t1').put('/attendance/daily', daily(TODAY, 'present', 'present')), 200);
    expect(await sheet(TODAY)).toMatchObject({
      [w.ids.student.s1]: 'present',
      [w.ids.student.s2]: 'present',
    });
  });

  step('another teacher cannot mark 8A', async () => {
    await ok(w.as('t2').put('/attendance/daily', daily(TODAY, 'present', 'present')), 403);
  });

  step('the class teacher edits today’s sheet the same day', async () => {
    await ok(w.as('t1').put('/attendance/daily', daily(TODAY, 'present', 'absent')), 200);
    expect((await sheet(TODAY))[w.ids.student.s2]).toBe('absent');
  });

  step('the class teacher resets one student back to unmarked', async () => {
    await ok(
      w
        .as('t1')
        .post('/attendance/reset', {
          sectionId: w.ids.s8A,
          date: TODAY,
          studentId: w.ids.student.s2,
        }),
      200,
    );
    const after = await sheet(TODAY);
    expect(after[w.ids.student.s1]).toBe('present');
    expect(after[w.ids.student.s2] ?? null).toBeNull();
  });

  step('the teacher cannot change a past day', async () => {
    const res = await ok<{ error: { code: string } }>(
      w.as('t1').put('/attendance/daily', daily(PAST_DAY, 'present', 'present')),
      403,
    );
    expect(res.error.code).toBe('day_closed');
  });

  step('the Admin corrects a past day only with a reason; audited old/new', async () => {
    const noReason = await ok<{ error: { code: string } }>(
      w.as('admin').put('/attendance/daily', daily(PAST_DAY, 'present', 'present')),
      400,
    );
    expect(noReason.error.code).toBe('reason_required');
    await ok(
      w
        .as('admin')
        .put('/attendance/daily', daily(PAST_DAY, 'present', 'present', 'Register was late')),
      200,
    );
    await ok(
      w
        .as('admin')
        .put('/attendance/daily', daily(PAST_DAY, 'present', 'absent', 'Parent called: sick')),
      200,
    );
    expect((await sheet(PAST_DAY))[w.ids.student.s2]).toBe('absent');
    const audit = await w.q<{ metadata: { correction?: boolean }; reason: string }>(
      `SELECT metadata, reason FROM audit_logs WHERE action = 'attendance.daily_saved' AND actor_user_id = $1 ORDER BY created_at`,
      [w.user.admin],
    );
    expect(audit.at(-1)).toMatchObject({
      metadata: { correction: true },
      reason: 'Parent called: sick',
    });
  });

  step('the Principal corrects a past day with a reason', async () => {
    await ok(
      w.as('principal').put('/attendance/daily', daily(PAST_DAY, 'present', 'present')),
      400,
    );
    await ok(
      w
        .as('principal')
        .put('/attendance/daily', daily(PAST_DAY, 'absent', 'present', 'Checked CCTV')),
      200,
    );
    expect(await sheet(PAST_DAY)).toMatchObject({
      [w.ids.student.s1]: 'absent',
      [w.ids.student.s2]: 'present',
    });
  });

  step('non-teaching staff cannot read or mark attendance', async () => {
    await ok(w.as('nts').get(`/attendance/registers?sectionId=${w.ids.s8A}&date=${TODAY}`), 403);
    await ok(w.as('nts').put('/attendance/daily', daily(TODAY, 'present', 'present')), 403);
  });
});
