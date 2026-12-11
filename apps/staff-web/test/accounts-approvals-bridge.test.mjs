// Round 1 (track B): runs src/bridge.js in a sandbox with a fake API.
// - an Admin finds the login details of an approved addition on the request's page, gets them once
// - every API call ends after 20 s (the sign-in "Verifying..." never spins for ever)
// - only a refused code is "incorrect"; a server error says what happened
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const tick = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};
const SID = '01a25700-0000-7000-8000-000000000001';
const request = (over = {}) => ({
  id: SID,
  type: 'teacher_addition',
  title: 'Teacher addition',
  scope: '',
  detail: '',
  payload: { fullName: 'Pooja Rane' },
  status: 'approved',
  requestedBy: { name: 'Asha Rao', role: 'school_admin' },
  requesterRole: 'school_admin',
  decidedBy: { name: 'Sunita Mahajan', role: 'principal' },
  createdAt: '2026-12-09T10:00:00.000Z',
  credentialsPending: true,
  ...over,
});

async function load(replies, over = {}) {
  const ME = {
    id: 'u1',
    fullName: 'Asha Rao',
    username: 'SCH0001AD0001',
    schools: [
      {
        schoolId: 's1',
        code: 'sch0001',
        name: 'Sunrise School',
        roles: ['school_admin'],
        permissions: ['approvals.request'],
      },
    ],
  };
  const calls = [];
  const toasts = [];
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    AbortController,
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
      calls.push({ method: init.method, url, body: init.body && JSON.parse(init.body) });
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword: false }
          : url === '/v1/me'
            ? ME
            : replies[`${init.method} ${url}`];
      const status = reply && reply.__status;
      return {
        status: status || 200,
        ok: !status,
        text: async () => JSON.stringify(reply ?? {}),
      };
    },
    ...over,
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = { A: { err: {} }, AS: {}, toast: (m) => toasts.push(m), closeSheet() {} };
  ctx.BR.hydrate = async () => {};
  ctx.BR._render2 = () => {};
  ctx.BR.boot(() => {});
  await ctx.BR.signIn('admin', 'SCH0001AD0001', 'my-own-password-1');
  Object.assign(ctx, {
    S: { role: 'admin', stack: [], seg: {}, tab: 'home' },
    APPROVALS: [],
    CHG: [],
    esc: (v) => String(v),
    ic: () => '',
    render() {},
    toast: (m) => toasts.push(m),
  });
  calls.length = 0;
  return { ctx, calls, toasts };
}

test('Admin: an approved addition offers the login details, once', async () => {
  const t = await load({
    'GET /v1/schools/s1/approvals/mine': { items: [request()] },
    [`POST /v1/schools/s1/approvals/${SID}/credentials`]: {
      credentials: { username: 'SCH0001TS0007', temporaryPassword: 'Abc123' },
    },
  });
  await t.ctx.BR.loadApprovals();
  const it = t.ctx.APPROVALS[0];
  assert.equal(it.status, 'approved');
  assert.match(t.ctx.BR.credCard(it), /data-act="apget:/);
  assert.equal(t.ctx.BR.act1(`apget:${SID}`), true);
  await tick();
  const card = t.ctx.BR.credCard(t.ctx.APPROVALS[0]);
  assert.match(card, /SCH0001TS0007/);
  assert.match(card, /Abc123/);
  assert.match(card, /Shown once/);
  // asking again does not reach the API a second time
  t.ctx.BR.act1(`apget:${SID}`);
  await tick();
  assert.equal(t.calls.filter((c) => c.url.endsWith('/credentials')).length, 1);
});

test('Admin: details already given out say where to ask; a pending request shows nothing', async () => {
  const t = await load({
    'GET /v1/schools/s1/approvals/mine': {
      items: [request({ credentialsPending: false }), request({ id: 'p1', status: 'pending' })],
    },
  });
  await t.ctx.BR.loadApprovals();
  const [done, pending] = t.ctx.APPROVALS.sort((a) => (a.sid === SID ? -1 : 1));
  assert.match(t.ctx.BR.credCard(done), /ask the Principal to reset the password/);
  assert.equal(t.ctx.BR.credCard(pending), '');
});

test('a decision made while the page was open is told in plain words', async () => {
  const t = await load({
    'GET /v1/schools/s1/approvals/mine': { items: [request({ status: 'pending' })] },
  });
  await t.ctx.BR.loadApprovals();
  t.ctx.BR.hydrate = async () => {};
  const mine = t.calls.length;
  assert.ok(mine > 0);
  // now the Principal approves
  const again = await load({
    'GET /v1/schools/s1/approvals/mine': { items: [request({ status: 'pending' })] },
  });
  await again.ctx.BR.loadApprovals();
  again.ctx.fetch = async (url) => ({
    status: 200,
    ok: true,
    text: async () => JSON.stringify(url.endsWith('/approvals/mine') ? { items: [request()] } : {}),
  });
  await again.ctx.BR.loadApprovals();
  assert.ok(
    again.toasts.some((m) =>
      /^Approved: Teacher addition\. Open it in My approval requests/.test(m),
    ),
    JSON.stringify(again.toasts),
  );
});

test('an API call that never answers ends after 20 s with a clear message', async () => {
  const t = await load({});
  // the 20 s timer fires at once; fetch hangs until it is aborted
  t.ctx.setTimeout = (f, ms) => setTimeout(f, ms >= 20000 ? 5 : ms);
  t.ctx.fetch = (url, init) =>
    new Promise((_, reject) =>
      init.signal.addEventListener('abort', () => reject(new Error('aborted'))),
    );
  const e = await t.ctx.BR.otpRequest('9876543210').then(
    () => null,
    (x) => x,
  );
  assert.match(String(e), /taking too long to respond/);
});

test('OTP: a refused code is incorrect; a server error is not called that', async () => {
  const bad = await load({
    'POST /v1/auth/otp/verify': { __status: 401, error: { message: 'x' } },
  });
  const e1 = await bad.ctx.BR.otpVerify('9876543210', '000000').catch((x) => x);
  assert.match(String(e1), /incorrect/);
  const down = await load({
    'POST /v1/auth/otp/verify': { __status: 500, error: { message: 'Server is busy' } },
  });
  const e2 = await down.ctx.BR.otpVerify('9876543210', '999999').catch((x) => x);
  assert.equal(e2, 'Server is busy');
});

test('the new texts are translated to Hindi and Marathi, pattern texts', async () => {
  const { JSDOM } = await import('jsdom');
  const { i18nData } = await import('../scripts/i18n-data.mjs');
  const i18n = readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
  const { window } = new JSDOM('<!DOCTYPE html><body><div id="app"></div></body>', {
    runScripts: 'outside-only',
    url: 'http://localhost/',
  });
  window.I18N_DATA = i18nData();
  window.eval(i18n);
  for (const lang of ['hi', 'mr']) {
    window.I18N.set(lang);
    for (const en of [
      'Get login details',
      'Login details were already given out. If they are lost, ask the Principal to reset the password.',
      'Waiting for Principal approval.',
      'The server is taking too long to respond. Check your connection and try again.',
      'Approved: Teacher addition',
      'Rejected: Teacher addition',
      'Approved: Teacher addition. Open it in My approval requests to get the login details.',
    ]) {
      const out = window.I18N.translate(en);
      assert.notEqual(out, en, `${lang}: ${en}`);
    }
  }
});
