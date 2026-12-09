// Backend batch 1 (decided by the user 2026-12-09): runs src/bridge.js in a sandbox with a fake
// API. The class teacher edits a student's attendance only for today; tapping today cycles
// Present, Absent and not marked, and saving "not marked" resets the mark (POST /attendance/reset)
// instead of re-saving the sheet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const tick = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
const TODAY = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const MONTH = TODAY.slice(0, 7);

async function load() {
  const ME = {
    id: 'u1',
    fullName: 'Rahul Patil',
    username: 'SCH0001TS0001',
    schools: [
      {
        schoolId: 's1',
        code: 'sch0001',
        name: 'Sunrise School',
        roles: ['teacher'],
        permissions: ['attendance.mark', 'attendance.read'],
      },
    ],
  };
  const replies = {
    'GET /v1/schools/s1/attendance/mine': {
      items: [{ sectionId: 'sec1', classTeacher: true, className: 'Class 8', sectionName: 'A' }],
    },
    [`GET /v1/schools/s1/attendance/registers?sectionId=sec1&date=${TODAY}`]: {
      date: TODAY,
      roster: [{ studentId: 'st1' }],
      daily: { marks: [{ studentId: 'st1', status: 'present' }] },
      periods: [],
    },
    [`GET /v1/schools/s1/attendance/students/st1?sectionId=sec1&month=${MONTH}`]: {
      student: { fullName: 'Aarav' },
      month: { days: [{ date: TODAY, status: 'present' }], holidays: [], present: 1, absent: 0 },
    },
  };
  const calls = [];
  const ctx = {
    console,
    setTimeout,
    Promise,
    S: { role: null },
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      addEventListener() {},
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      documentElement: { style: {} },
    },
    fetch: async (url, init) => {
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ method: init.method, url, body });
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword: false }
          : url === '/v1/me'
            ? ME
            : replies[`${init.method} ${url}`];
      return { status: 200, ok: true, text: async () => JSON.stringify(reply ?? {}) };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = { A: { err: {} }, AS: {}, aEnter() {}, renderAuth() {}, toast() {}, closeSheet() {} };
  ctx.BR.hydrate = async () => {};
  ctx.BR._render2 = () => {};
  ctx.BR.boot(() => {});
  await ctx.BR.signIn('teacher', 'SCH0001TS0001', 'my-own-password-1');
  Object.assign(ctx, {
    S: { role: 'teacher', stack: [], att: {}, attMode: 'daily' },
    render() {},
    act() {},
  });
  ctx.BR.att({ esc: (s) => String(s) });
  await tick();
  calls.length = 0;
  return { ctx, calls };
}

test('class teacher: today cycles P, A, not marked; saving "not marked" resets the mark', async () => {
  const t = await load();
  const key = `st1|${MONTH}`;
  // The first tap loads the student's month; cancel and start again with it loaded.
  assert.equal(t.ctx.BR.act1(`athEo:${key}`), true);
  t.ctx.BR.act1(`athE:${TODAY}`);
  await tick();
  t.ctx.BR.act1('athEx');
  t.ctx.BR.act1(`athEo:${key}`);
  t.ctx.BR.act1(`athE:${TODAY}`); // present -> absent
  t.ctx.BR.act1(`athE:${TODAY}`); // absent -> not marked
  t.calls.length = 0;
  assert.equal(t.ctx.BR.act1('athEs'), true);
  await tick();
  assert.deepEqual(
    t.calls.filter((c) => c.method !== 'GET').map((c) => [c.method, c.url, c.body]),
    [
      [
        'POST',
        '/v1/schools/s1/attendance/reset',
        { sectionId: 'sec1', date: TODAY, studentId: 'st1' },
      ],
    ],
  );
});
