// Staff accounts (user's decisions 2026-12-12): "Set your password" can be skipped by staff, a
// Home reminder and Profile Change password follow; the Vice Principal has no add-staff or reset
// buttons; the Principal has a Reset password section on Admin accounts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { buildPage } from '../scripts/page.mjs';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const EXPIRES = '2026-12-19T10:00:00.000Z';

async function signInOnTemporaryPassword() {
  const calls = [];
  const clicks = [];
  const ME = {
    id: 'u1',
    fullName: 'Rahul Deshmukh',
    username: 'SCH0001TS0001',
    temporaryPasswordExpiresAt: EXPIRES,
    schools: [{ schoolId: 's1', code: 'sch0001', name: 'Sunrise', roles: ['teacher'] }],
  };
  const ctx = {
    console,
    ic: () => '<ic>',
    render() {},
    setTimeout,
    Promise,
    S: { role: null, stack: [] },
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      addEventListener(type, fn, capture) {
        if (type === 'click' && capture) clicks.push(fn);
      },
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      documentElement: { style: {} },
    },
    fetch: async (url, init) => {
      calls.push(`${(init && init.method) || 'GET'} ${url}`);
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword: true }
          : url === '/v1/me'
            ? ME
            : {};
      return {
        status: url.endsWith('/skip') ? 204 : 200,
        ok: true,
        text: async () => JSON.stringify(reply),
      };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  const entered = [];
  ctx.__P2 = {
    A: { err: {}, role: 'teacher' },
    AS: {},
    aEnter: (r) => entered.push(r),
    renderAuth() {},
    toast() {},
    closeSheet() {},
    aHead: (t, s) => `<h>${t}|${s}</h>`,
    aField: (l) => `<f>${l}</f>`,
    aIn: () => '<i>',
    aBtn: (l, a) => `<b data-aact="${a}">${l}</b>`,
    aRoleName: () => 'Teaching Staff',
  };
  ctx.BR.hydrate = async () => {};
  ctx.BR._render2 = () => {};
  ctx.BR.boot(() => {});
  await ctx.BR.signIn('teacher', 'SCH0001TS0001', 'Kp7mQ2');
  return { ctx, calls, clicks, entered };
}

test('staff on a temporary password may skip; Home and Profile remind them', async () => {
  const { ctx, calls, clicks, entered } = await signInOnTemporaryPassword();
  ctx.__P2.A.scr = 'setpw';
  const view = ctx.__P2.AS.setpw();
  assert.match(view.dock, /data-aact="pwskip">Skip for now/);
  assert.match(view.body, /change it later from Profile, before 19\/12\/2026\./);

  const button = { dataset: { aact: 'pwskip' } };
  const ev = {
    // Only the bridge's own selector matches (not sign-out).
    target: { closest: (sel) => (sel.includes('pwskip') ? button : null) },
    stopPropagation() {},
    preventDefault() {},
  };
  clicks.forEach((fn) => fn(ev));
  for (let i = 0; i < 20 && !entered.length; i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(calls.includes('POST /v1/me/password/skip'));
  assert.deepEqual(entered, ['teacher']);

  ctx.S.role = 'teacher';
  assert.match(ctx.BR.pwNote(), /Change it before 19\/12\/2026\./);
  const h = {
    sec: (t) => `<s>${t}</s>`,
    card: (r) => r.join(''),
    row: (r) => `${r.t}:${r.go}:${r.d}`,
  };
  assert.match(ctx.BR.pwRow(h), /Change password:chpw:Temporary password until 19\/12\/2026/);
  const form = ctx.BR.chpw({ field: (l) => `[${l}]`, input: () => '' });
  assert.match(form.body, /\[Current password\]\[New password\]\[Confirm new password\]/);

  // Dismissed: no reminder for the rest of this sign-in.
  clicks.forEach((fn) =>
    fn({
      ...ev,
      target: {
        closest: (sel) => (sel.includes('pwNoteOff') ? { dataset: { act: 'pwNoteOff' } } : null),
      },
    }),
  );
  assert.equal(ctx.BR.pwNote(), '');

  // The Principal signs in by OTP: no Change password in Profile.
  ctx.S.role = 'principal';
  assert.equal(ctx.BR.pwRow(h), '');
});

test('the page hides add-staff and reset for the Vice Principal, live mode only', () => {
  const { page } = buildPage();
  for (const s of [
    "(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-go=\"addacct:vp\">",
    "(BR.live&&S.role==='vp'?'':'<button class=\"bt ol w\" data-act=\"addT\">",
    "(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-act=\"rstA:'+i+'\">",
    "(BR.live&&S.role==='principal'?BR.pwResetSec(ADM,",
  ]) {
    assert.ok(page.includes(s), s);
  }
});

test('the Principal reset section lists active Admins and Vice Principals with Reset', async () => {
  const { ctx } = await signInOnTemporaryPassword();
  const html = ctx.BR.pwResetSec(
    [
      { n: 'Asha Rao', role: 'Admin', u: 'SCH0001A0001', st: 'Active' },
      { n: 'Off Person', role: 'Admin', u: 'SCH0001A0002', st: 'Deactivated' },
      { n: 'Meera K', role: 'Vice Principal', u: 'SCH0001VP0001', st: 'Active' },
    ],
    { sec: (t) => `<s>${t}</s>`, ini: () => 'AR', esc: (x) => x },
  );
  assert.match(html, /data-act="rstA:0">Reset/);
  assert.match(html, /data-act="rstA:2">Reset/);
  assert.doesNotMatch(html, /Off Person/);
});
