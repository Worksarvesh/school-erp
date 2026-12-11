// Phase 2 (decided by the user 2026-12-09): runs src/bridge.js in a sandbox with a fake API.
// An Admin's setup change (syllabus publish, academic year, class subjects) goes out as an
// approval request and nothing changes on the page until it is approved; fee structures are never
// sent; a Vice Principal reads the combined inbox, sees the Admin workspace in the requester line
// and decides in the request's own school.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const plain = (v) => JSON.parse(JSON.stringify(v));
const tick = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
const request = (over = {}) => ({
  id: '01a25700-0000-7000-8000-000000000001',
  type: 'setup_change',
  title: 'x',
  scope: '',
  detail: '',
  payload: {},
  status: 'pending',
  requestedBy: { name: 'Kavita Joshi', role: 'school_admin' },
  requesterRole: 'school_admin',
  decidedBy: null,
  createdAt: '2026-12-09T10:00:00.000Z',
  ...over,
});

async function load(role, replies) {
  const ME = {
    id: 'u1',
    fullName: 'Asha Rao',
    username: 'SCH0001AD0001',
    schools: [
      {
        schoolId: 's1',
        code: 'sch0001',
        name: 'Sunrise School',
        roles: [role === 'vp' ? 'vice_principal' : 'school_admin'],
        permissions:
          role === 'vp'
            ? ['approvals.decide', 'approvals.request']
            : ['approvals.request', 'academics.request_change', 'syllabus.edit'],
      },
    ],
  };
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
  ctx.__P2 = {
    A: { err: {} },
    AS: {},
    aEnter() {},
    renderAuth() {},
    toast: (m) => toasts.push(m),
    closeSheet() {},
    getCR: () => null,
  };
  ctx.BR.hydrate = async () => {};
  ctx.BR._render2 = () => {};
  ctx.BR.boot(() => {});
  await ctx.BR.signIn(role, 'SCH0001AD0001', 'my-own-password-1');
  Object.assign(ctx.BR.ids, { year: 'y1', yearName: '2026–27', cls: { 8: 'c8' } });
  const y = { id: 'syl1', st: 'draft', src: '', ch: [{ id: 'ch1', t: 'Numbers' }] };
  Object.assign(ctx, {
    S: { role, stack: ['sylset:8~~Mathematics'], seg: { sym: 'm1' }, tab: 'setup' },
    APPROVALS: [],
    CHG: [],
    SETUP: { start: '2026-04-01', end: '2027-03-31' },
    FS: { pending: true },
    fsSave() {},
    CSUBJ: { 8: ['Mathematics'] },
    CSUBJS: {},
    SUBJ: ['Mathematics'],
    SUBJ_CUSTOM: [],
    subjFor: (c) => ctx.CSUBJ[c] || [],
    CLN: (c) => `Class ${c}`,
    syDraft: () => ({ s: '2026-04-01', e: '2027-04-30' }),
    todayIso: () => '2026-12-09',
    sylCur: () => ({ key: '8||Mathematics|m1', y }),
    curKey: () => ctx.S.stack[ctx.S.stack.length - 1],
    closeSheet() {},
    render() {},
    toast: (m) => toasts.push(m),
  });
  calls.length = 0;
  return { ctx, calls, toasts, y };
}

const sent = (t) => t.calls.filter((c) => c.method === 'POST').map((c) => [c.url, c.body]);

test('Admin: publishing a syllabus is a request; the syllabus stays a draft', async () => {
  const t = await load('admin', {
    'POST /v1/schools/s1/approvals': { request: request(), applied: false },
  });
  assert.equal(t.ctx.BR.act1('sylPub:1'), true);
  await tick();
  assert.deepEqual(sent(t), [
    [
      '/v1/schools/s1/approvals',
      {
        type: 'setup_change',
        title: 'Publish syllabus',
        scope: 'Syllabus',
        detail: '',
        payload: { change: 'syllabus.publish', syllabusId: 'syl1' },
      },
    ],
  ]);
  assert.equal(t.y.st, 'draft');
  assert.deepEqual(t.toasts, [
    'Publish syllabus sent to the Principal or Vice Principal for approval',
  ]);
});

test('Admin: new academic year dates go to the Principal; the page keeps the old dates', async () => {
  const t = await load('admin', {
    'POST /v1/schools/s1/approvals': {
      request: request({ type: 'academic_year' }),
      applied: false,
    },
  });
  t.ctx.S.stack = ['setup', 'setyear'];
  assert.equal(t.ctx.BR.act1('setYearSave'), true);
  await tick();
  const [[, body]] = sent(t);
  assert.equal(body.type, 'academic_year');
  assert.deepEqual(body.payload, {
    cls: 'All classes',
    docs: '—',
    yearId: 'y1',
    name: '2026–27',
    startsOn: '2026-04-01',
    endsOn: '2027-04-30',
  });
  assert.equal(t.ctx.SETUP.end, '2027-03-31');
  assert.deepEqual(t.toasts, ['Academic year dates 2026–27 sent to the Principal for approval']);
});

test('Admin: class subjects the design changed are put back and sent as one request', async () => {
  const t = await load('admin', {
    'POST /v1/schools/s1/approvals': { request: request(), applied: false },
  });
  // What the design itself does on "Add": its own copy changes at once.
  assert.equal(t.ctx.BR.act1('subAddOk:8'), false);
  t.ctx.CSUBJ[8] = ['Mathematics', 'Art'];
  await tick();
  assert.deepEqual(plain(t.ctx.CSUBJ[8]), ['Mathematics']);
  const [[, body]] = sent(t);
  assert.deepEqual(body.payload, {
    change: 'class.subjects',
    classId: 'c8',
    subjectNames: ['Mathematics', 'Art'],
    cls: 'Class 8',
  });
});

test('Admin: a fee structure is never sent (fees are out of V1)', async () => {
  const t = await load('admin', {});
  assert.equal(t.ctx.BR.act1('fssave'), true);
  await tick();
  assert.deepEqual(sent(t), []);
});

test('Vice Principal: reads the inbox, sees the workspace, decides in its school', async () => {
  const item = request({
    id: '01a25700-0000-7000-8000-0000000000aa',
    type: 'holiday',
    title: 'New holiday, Diwali',
    school: { id: 'w1', name: 'Sunrise School · Kavita Joshi', workspace: true },
  });
  const t = await load('vp', {
    'GET /v1/schools/s1/approvals/mine': { items: [] },
    'GET /v1/schools/s1/approvals/inbox': { items: [item] },
    [`POST /v1/schools/w1/approvals/${item.id}/approve`]: { ...item, status: 'approved' },
  });
  await t.ctx.BR.loadApprovals();
  assert.ok(t.calls.some((c) => c.url === '/v1/schools/s1/approvals/inbox'));
  const it = t.ctx.APPROVALS[0];
  assert.equal(it.role, 'Admin · Sunrise School · Kavita Joshi');
  t.calls.length = 0;
  assert.equal(t.ctx.BR.act2(`approveY:${it.id}`), true);
  await tick();
  assert.deepEqual(sent(t), [[`/v1/schools/w1/approvals/${item.id}/approve`, {}]]);
});

test('pre-primary classes go to the API with grades below 1; other names are refused', async () => {
  const t = await load('admin', {});
  const grade = (nm) => {
    const p = t.ctx.BR.chgPayload({ op: 'addClass', d: { nm, sl: ['A'] } });
    return p.err ? p.err : p.classes[0].grade;
  };
  assert.deepEqual(
    ['Nursery', 'LKG', 'KG 1', 'UKG', 'KG2', 'Class 3'].map(grade),
    [-2, -1, -1, 0, 0, 3],
  );
  assert.match(grade('Playgroup'), /Only Nursery, LKG, UKG/);
});
