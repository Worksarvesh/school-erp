/**
 * Journey 4: notices to each audience, and who sees them. Readers: t1 (class teacher of 8A),
 * t2 (teaches 8B only), non-teaching staff, Admin, Vice Principal, a student of 8A, a student of
 * 8B, and the other school's student. Publishers (Principal, VP, Admin) see every notice.
 */
import { buildWorld, ok, OTHER, type World } from './support/world.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

const READERS = ['t1', 't2', 'nts', 'admin', 'vp', 's1', 's3'] as const;
type Reader = (typeof READERS)[number];

async function titlesFor(who: string, school?: string) {
  const res = await ok<{ items: { title: string }[] }>(w.as(who, school).get('/notices'), 200);
  return res.items.map((n) => n.title);
}

/** Publishes as `publisher` and checks exactly `sees` (of READERS) get it. */
async function publishAndCheck(publisher: string, title: string, audience: object, sees: Reader[]) {
  await ok(w.as(publisher).post('/notices', { title, body: 'Details', ...audience }), 201);
  const seen: Record<string, boolean> = {};
  const expected: Record<string, boolean> = {};
  for (const r of READERS) {
    seen[r] = (await titlesFor(r)).includes(title);
    expected[r] = sees.includes(r);
  }
  expect(seen).toEqual(expected);
  expect(await titlesFor('principal')).toContain(title);
  expect(await titlesFor('sB', OTHER)).not.toContain(title);
}

// Audiences are independent: plain `it`, so one failing audience does not hide the others.
describe('4 notices: each audience, who sees it and who does not', () => {
  const step = it;
  step('Principal publishes to the whole school: everyone sees it', () =>
    publishAndCheck('principal', 'Whole school (P)', { audience: 'all' }, [...READERS]),
  );

  step('Vice Principal publishes to the whole school too', () =>
    publishAndCheck('vp', 'Whole school (VP)', { audience: 'all' }, [...READERS]),
  );

  step('teaching staff: teachers, Admin and VP; not non-teaching staff or students', () =>
    publishAndCheck('admin', 'Teaching staff', { audience: 'teaching_staff' }, [
      't1',
      't2',
      'admin',
      'vp',
    ]),
  );

  step('non-teaching staff: non-teaching, Admin and VP; not teachers or students', () =>
    publishAndCheck('admin', 'Non-teaching staff', { audience: 'non_teaching_staff' }, [
      'nts',
      'admin',
      'vp',
    ]),
  );

  step('all staff: every staff member, no students', () =>
    publishAndCheck('principal', 'All staff', { audience: 'staff' }, [
      't1',
      't2',
      'nts',
      'admin',
      'vp',
    ]),
  );

  step('students: every student, no teachers or non-teaching staff', () =>
    publishAndCheck('vp', 'All students', { audience: 'students' }, ['s1', 's3', 'admin', 'vp']),
  );

  step('class 8 section A: its students and its teacher only', () =>
    publishAndCheck('admin', 'Section 8A', { audience: 'sections', sectionIds: [w.ids.s8A] }, [
      's1',
      't1',
      'admin',
      'vp',
    ]),
  );

  step('class 8 both sections: students and teachers of 8A and 8B', () =>
    publishAndCheck(
      'principal',
      'Class 8',
      { audience: 'sections', sectionIds: [w.ids.s8A, w.ids.s8B] },
      ['s1', 's3', 't1', 't2', 'admin', 'vp'],
    ),
  );

  step('teachers, non-teaching staff and students cannot publish', async () => {
    for (const who of ['t1', 'nts', 's1']) {
      await ok(w.as(who).post('/notices', { title: 'x', audience: 'all' }), 403);
    }
  });

  // The design's "Admins" audience; the API has no such audience yet (not owned by Track A/B).
  step(
    'admins only: Admin and VP see it; teachers, staff and students do not (audience not built)',
    () => publishAndCheck('principal', 'Admins only', { audience: 'admins' }, ['admin', 'vp']),
  );
});
