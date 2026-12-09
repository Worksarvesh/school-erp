/**
 * Journey 7: a teacher applies for leave; only the Principal or the Vice Principal decides (the
 * Admin cannot); a substitute is assigned for the period and sees the cover; a second request is
 * rejected with a reason.
 */
import { buildWorld, day, ok, SCHOOL_DAY, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

journey('7 leave: apply -> Principal/VP decide -> substitution', (step) => {
  let leaveId: string;
  let otherLeave: string;

  step('the teacher applies for leave', async () => {
    leaveId = (
      await ok<{ id: string }>(
        w
          .as('t1')
          .post('/leave', { leaveType: 'sick', from: SCHOOL_DAY, to: SCHOOL_DAY, reason: 'Fever' }),
        201,
      )
    ).id;
    const mine = await ok<{ items: { id: string; status: string }[] }>(
      w.as('t1').get('/leave/mine'),
      200,
    );
    expect(mine.items).toEqual([expect.objectContaining({ id: leaveId, status: 'pending' })]);
  });

  step('the Admin cannot see or decide leave', async () => {
    await ok(w.as('admin').get('/leave'), 403);
    await ok(w.as('admin').post(`/leave/${leaveId}/approve`), 403);
    await ok(w.as('t2').post(`/leave/${leaveId}/approve`), 403);
  });

  step('the Principal and the VP see it with the periods it affects', async () => {
    for (const who of ['principal', 'vp']) {
      const list = await ok<{ items: { id: string }[] }>(w.as(who).get('/leave'), 200);
      expect(list.items.map((l) => l.id)).toContain(leaveId);
    }
    const one = await ok<{ periods: { periodNo: number }[] }>(
      w.as('vp').get(`/leave/${leaveId}`),
      200,
    );
    expect(one.periods.map((p) => p.periodNo)).toEqual([1]);
  });

  step('the VP approves; a second decision is refused', async () => {
    await ok(w.as('vp').post(`/leave/${leaveId}/approve`), 200);
    const twice = await ok<{ error: { code: string } }>(
      w.as('principal').post(`/leave/${leaveId}/approve`),
      409,
    );
    expect(twice.error.code).toBe('not_pending');
  });

  step('the Admin assigns a free teacher as substitute for period 1', async () => {
    const free = await ok<{ items: { staffId?: string; id?: string; fullName: string }[] }>(
      w
        .as('admin')
        .get(`/substitutions/free?date=${SCHOOL_DAY}&periodNo=1&subjectId=${w.ids.math}`),
      200,
    );
    expect(free.items.map((t) => t.fullName)).toContain('Sneha Wankhede');
    await ok(
      w.as('admin').post('/substitutions', {
        date: SCHOOL_DAY,
        sectionId: w.ids.s8A,
        periodNo: 1,
        substituteStaffId: w.ids.staff.t2,
      }),
      201,
    );
    const today = await ok<{ covered: number; uncovered: number }>(
      w.as('admin').get(`/substitutions?date=${SCHOOL_DAY}`),
      200,
    );
    expect(today).toMatchObject({ covered: 1, uncovered: 0 });
  });

  step('the substitute sees the cover and is notified', async () => {
    const mine = await ok<{ items: unknown[] }>(
      w.as('t2').get(`/substitutions/mine?date=${SCHOOL_DAY}`),
      200,
    );
    expect(mine.items).toHaveLength(1);
    const bell = await ok<{ items: { title: string }[] }>(w.as('t2').get('/notifications'), 200);
    expect(bell.items.map((n) => n.title)).toContain('You have a substitution');
  });

  step('the Principal rejects another request with a reason; the teacher sees it', async () => {
    otherLeave = (
      await ok<{ id: string }>(
        w
          .as('t2')
          .post('/leave', { leaveType: 'casual', from: day(10), to: day(10), reason: 'Family' }),
        201,
      )
    ).id;
    await ok(w.as('principal').post(`/leave/${otherLeave}/reject`), 400);
    await ok(
      w.as('principal').post(`/leave/${otherLeave}/reject`, { reason: 'Exams that week' }),
      200,
    );
    const mine = await ok<{ items: { id: string; status: string }[] }>(
      w.as('t2').get('/leave/mine'),
      200,
    );
    expect(mine.items.find((l) => l.id === otherLeave)?.status).toBe('rejected');
  });
});
