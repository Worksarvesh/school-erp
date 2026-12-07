// Runs src/bridge.js in a sandbox with a fake API and the few design functions the syllabus
// wiring calls: the first chapter creates the syllabus on the server, textbook suggestions come back
// in the design's shape, and a refused chapter order is put back.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const ME = {
  id: 'u1',
  fullName: 'Asha Rao',
  username: 'SCH0001AD0001',
  schools: [{ schoolId: 's1', code: 'sch0001', name: 'Sunrise School', roles: ['school_admin'] }],
};
// Values made inside the sandbox have its own prototypes: compare them as plain data.
const plain = (v) => JSON.parse(JSON.stringify(v));
const tick = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};

async function load(replies) {
  const calls = [];
  const toasts = [];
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
      documentElement: { style: {} },
    },
    fetch: async (url, init) => {
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ method: init.method, url, body });
      const key = `${init.method} ${url}`;
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword: false }
          : url === '/v1/me'
            ? ME
            : replies[key];
      if (reply && reply.status >= 400) {
        return { status: reply.status, ok: false, text: async () => JSON.stringify(reply.body) };
      }
      return { status: 200, ok: true, text: async () => JSON.stringify(reply ?? {}) };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = {
    A: { err: {} },
    AS: {},
    aEnter() {},
    renderAuth() {},
    toast() {},
    getCR: () => null,
  };
  ctx.BR.hydrate = async () => {};
  ctx.BR.boot(() => {});
  await ctx.BR.signIn('admin', 'SCH0001AD0001', 'my-own-password-1');
  Object.assign(ctx.BR.ids, { year: 'y1', cls: { 8: 'c8' }, subj: { Mathematics: 'sub1' } });
  // The design's own pieces the wiring uses.
  const y = { st: 'draft', src: '', ch: [] };
  Object.assign(ctx, {
    S: { role: 'admin', stack: ['sylset:8~~Mathematics'], seg: { sym: 'm1' }, tab: 'setup' },
    SYLB: {},
    sylKey: (c, st, sb, m) => `${c}|${st || ''}|${sb}|${m}`,
    sylCur: () => ({ key: '8||Mathematics|m1', y }),
    streamsOf: () => [],
    curKey: () => ctx.S.stack[ctx.S.stack.length - 1],
    chRead: () => ({ t: 'Rational numbers', no: '', sc: 'Part 1', tp: ['Number line'] }),
    closeSheet() {},
    render() {},
    toast: (m) => toasts.push(m),
  });
  calls.length = 0;
  return { ctx, calls, toasts, y };
}

test('the first chapter creates the syllabus, then adds the chapter', async () => {
  const full = {
    id: 'syl1',
    status: 'draft',
    sourceBookId: null,
    chapters: [],
  };
  const t = await load({
    'POST /v1/schools/s1/syllabi': full,
    'POST /v1/schools/s1/syllabi/syl1/chapters': {
      id: 'ch1',
      title: 'Rational numbers',
      chapterNo: null,
      section: 'Part 1',
      topics: ['Number line'],
    },
  });
  assert.equal(t.ctx.BR.act1('chAddOk'), true);
  await tick();
  assert.deepEqual(
    t.calls.map((c) => [c.method, c.url, c.body]),
    [
      [
        'POST',
        '/v1/schools/s1/syllabi',
        { academicYearId: 'y1', classId: 'c8', subjectId: 'sub1', schoolMediumId: 'm1' },
      ],
      [
        'POST',
        '/v1/schools/s1/syllabi/syl1/chapters',
        { title: 'Rational numbers', chapterNo: null, section: 'Part 1', topics: ['Number line'] },
      ],
    ],
  );
  assert.equal(t.y.id, 'syl1');
  assert.deepEqual(plain(t.y.ch), [
    { id: 'ch1', t: 'Rational numbers', no: '', sc: 'Part 1', tp: ['Number line'] },
  ]);
  assert.equal(t.ctx.SYLB['8||Mathematics|m1'], t.y);
  assert.deepEqual(t.toasts, ['Chapter added']);
});

test('suggestions are asked once and come back in the design shape, matches flagged', async () => {
  const url = 'GET /v1/schools/s1/syllabus-suggestions?classId=c8&subjectId=sub1&schoolMediumId=m1';
  const t = await load({
    [url]: {
      reason: null,
      items: [
        {
          bookId: 'B8EM',
          title: 'Mathematics',
          subjectName: 'Mathematics',
          medium: 'English',
          chapterCount: 2,
          match: true,
        },
      ],
    },
  });
  assert.deepEqual(plain(t.ctx.BR.sylBooks(8, 'Mathematics', 'm1').L), []); // loading
  await tick();
  const r = t.ctx.BR.sylBooks(8, 'Mathematics', 'm1');
  assert.equal(r.L.length, 1);
  assert.equal(r.L[0].id, 'B8EM');
  assert.equal(r.L[0].m, 'English');
  assert.equal(r.L[0].ch.length, 2);
  assert.equal(t.ctx.BR.book('B8EM'), r.L[0]);
  assert.equal(t.calls.length, 1);
});

test('a board without suggestions maps to the design board flag', async () => {
  const url = 'GET /v1/schools/s1/syllabus-suggestions?classId=c8&subjectId=sub1&schoolMediumId=m1';
  const t = await load({ [url]: { reason: 'board_not_supported', items: [] } });
  t.ctx.BR.sylBooks(8, 'Mathematics', 'm1');
  await tick();
  assert.deepEqual(plain(t.ctx.BR.sylBooks(8, 'Mathematics', 'm1')), { why: 'board' });
});

test('a chapter order the API refuses is put back', async () => {
  const t = await load({
    'PUT /v1/schools/s1/syllabi/syl1/chapters/order': {
      status: 409,
      body: { error: { code: 'conflict', message: 'The chapters changed. Reload.' } },
    },
  });
  const a = { id: 'a', t: 'A' };
  const b = { id: 'b', t: 'B' };
  Object.assign(t.y, { id: 'syl1', ch: [a, b] });
  t.ctx.BR.sylOrder(t.y, [1, 0]);
  assert.deepEqual(t.y.ch, [b, a]); // shown at once
  await tick();
  assert.deepEqual(t.calls[0].body, { chapterIds: ['b', 'a'] });
  assert.deepEqual(t.y.ch, [a, b]);
  assert.deepEqual(t.toasts, ['The chapters changed. Reload.']);
});
