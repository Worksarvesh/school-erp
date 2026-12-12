// Staff accounts (user's decisions 2026-12-12): "Set your password" can be skipped, a Home
// reminder follows, Profile says who resets passwords (no self-service change); the Vice Principal
// has no add-staff or reset buttons; nobody but the Admin adds teachers; the Principal has a Reset
// password section on Admin accounts and no Deactivate on a Vice Principal account.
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

test('staff on a temporary password may skip; Home reminds them; Profile says who resets', async () => {
  const { ctx, calls, clicks, entered } = await signInOnTemporaryPassword();
  ctx.__P2.A.scr = 'setpw';
  const view = ctx.__P2.AS.setpw();
  assert.match(view.dock, /data-aact="pwskip">Skip for now/);
  assert.match(view.body, /skip this for now\. Your temporary password works until 19\/12\/2026\./);
  assert.doesNotMatch(view.body, /Profile/);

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
  assert.match(
    ctx.BR.pwNote(),
    /when you next sign in, before 19\/12\/2026, or ask the Admin to reset it\./,
  );
  assert.doesNotMatch(ctx.BR.pwNote(), /chpw|Change password/);
  ctx.S.role = 'vp';
  assert.match(ctx.BR.pwNote(), /or ask the Principal to reset it\./);
  ctx.S.role = 'teacher';
  const h = { sec: (t) => `<s>${t}</s>` };
  assert.match(
    ctx.BR.pwRow(h),
    /<s>Account<\/s><p class="note">Passwords are reset only by the Principal \(for Admin and Vice Principal\) or the Admin \(for teaching staff, non-teaching staff and students\)\.<\/p>/,
  );
  assert.equal(ctx.BR.chpw, undefined);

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
});

test('the page hides add-staff, reset and VP Deactivate as decided, live mode only', () => {
  const { page } = buildPage();
  for (const s of [
    "(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-go=\"addacct:vp\">",
    '(BR.live?\'\':\'<button class="bt ol w" data-act="addT">',
    "(BR.live&&S.role==='vp'?'':'<button class=\"bt ol\" data-act=\"rstA:'+i+'\">",
    "(BR.live&&on&&x.role==='Vice Principal'?'':'<button class=\"bt '+(on?'dg':'ol')+'\" data-act=\"tglA:",
    "(BR.live&&S.role==='principal'?BR.pwResetSec(ADM,",
  ]) {
    assert.ok(page.includes(s), s);
  }
  assert.ok(!page.includes("V['chpw']"));
});

test('reset and shown-once texts say the change is optional, live mode only', () => {
  const { page } = buildPage();
  const optional = 'set their own password, which they may skip for now; it expires after 7 days.';
  // Account page note, shown-once card, reset confirm sheet.
  assert.equal(page.split(optional).length - 1, 3);
  for (const old of [
    'The person must set their own password at next sign-in.',
    '. They must set a new password at first sign-in.',
    "' must set a new one at next sign-in.",
  ]) {
    assert.ok(page.includes("(BR.live?'"), old);
    assert.equal(page.split(old).length - 1, 1, old); // kept only for the proof (API off) build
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
