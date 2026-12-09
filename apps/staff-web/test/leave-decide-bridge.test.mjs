// Follow-up to backend batch 1 (decided by the user 2026-12-09): the Admin home shows
// "Leave requests" and its screens only to members with leave.decide (permission-driven).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');

async function adminHome(permissions) {
  const ME = {
    id: 'u1',
    fullName: 'Asha Rao',
    username: 'SCH0001AD0001',
    schools: [
      { schoolId: 's1', code: 'sch0001', name: 'Sunrise', roles: ['school_admin'], permissions },
    ],
  };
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
    fetch: async (url) => {
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword: false }
          : url === '/v1/me'
            ? ME
            : {};
      return { status: 200, ok: true, text: async () => JSON.stringify(reply) };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = { A: { err: {} }, AS: {}, aEnter() {}, renderAuth() {}, toast() {}, closeSheet() {} };
  ctx.BR.hydrate = async () => {};
  ctx.BR._render2 = () => {};
  ctx.BR.boot(() => {});
  await ctx.BR.signIn('admin', 'SCH0001AD0001', 'my-own-password-1');
  const V = {
    'admin.home': () => ({ title: 'Home', body: '' }),
    'teacher.home': () => ({ body: '' }),
  };
  ctx.BR.lv({
    V,
    MORE: { teacher: [['Me', [['x']]]] },
    sec: (t) => `<sec>${t}</sec>`,
    card: (rows) => rows.join(''),
    row: (r) => `<row go="${r.go}">${r.t}</row>`,
  });
  return V;
}

test('Admin without leave.decide: no Leave requests row, screens closed; own leave stays', async () => {
  const V = await adminHome(['leave.apply']);
  const body = V['admin.home']().body;
  assert.doesNotMatch(body, /go="lvreq"/);
  assert.match(body, /go="lvtoday"/);
  assert.match(V.lvreq().body, /You do not decide staff leave/);
  assert.match(V.lvd().body, /You do not decide staff leave/);
  assert.equal(typeof V.leave, 'function');
});

test('member with leave.decide sees Leave requests', async () => {
  const V = await adminHome(['leave.apply', 'leave.decide']);
  assert.match(V['admin.home']().body, /go="lvreq"/);
});
