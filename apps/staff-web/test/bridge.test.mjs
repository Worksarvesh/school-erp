// Runs src/bridge.js in a sandbox with a fake API and page: first sign-in password change, and
// "Download credentials" built from what the screen already holds (no API call).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const ME = {
  id: 'u1',
  fullName: 'Asha Rao',
  username: 'SCH0001TS0007',
  schools: [{ schoolId: 's1', code: 'sch0001', name: 'Sunrise School', roles: ['teacher'] }],
};

function load({ mustChangePassword, me = ME }) {
  const calls = [];
  const stored = [];
  const fields = {};
  const downloads = [];
  const blobs = new Map();
  const A = { err: {}, role: 'teacher' };
  const ctx = {
    console,
    setTimeout,
    Promise,
    Blob,
    crypto: globalThis.crypto,
    S: { role: null },
    history: { replaceState() {} },
    sessionStorage: {
      getItem: () => null,
      setItem: (k, v) => stored.push(v),
      removeItem() {},
    },
    URL: {
      createObjectURL: (blob) => {
        blobs.set('blob:1', blob);
        return 'blob:1';
      },
      revokeObjectURL() {},
    },
    document: {
      addEventListener() {},
      getElementById: (id) => (id in fields ? { value: fields[id] } : null),
      documentElement: { style: {} },
      body: { appendChild() {} },
      createElement: () => {
        const link = {
          click: () => downloads.push({ name: link.download, blob: blobs.get(link.href) }),
          remove() {},
        };
        return link;
      },
    },
    fetch: async (url, init) => {
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ method: init.method, url, body });
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword }
          : url === '/v1/me'
            ? me
            : null;
      return {
        status: reply ? 200 : 204,
        ok: true,
        text: async () => (reply ? JSON.stringify(reply) : ''),
      };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  const P2 = {
    A,
    entered: [],
    renders: 0,
    AS: { role: () => ({ title: 'role' }) },
    aEnter: (role) => P2.entered.push(role),
    renderAuth: () => P2.renders++,
    aHead: (h) => `<h1>${h}</h1>`,
    aField: (label, key, inner) => `${label}:${inner}`,
    aIn: (key) => `<input id="f-${key}">`,
    aBtn: (label, act) => `[${act}]`,
    aRoleName: () => 'Teaching Staff',
    toast() {},
    getCR: () => null,
  };
  ctx.__P2 = P2;
  ctx.BR.hydrate = async () => {}; // school data loading is outside this test
  ctx.BR.boot(() => {});
  return { BR: ctx.BR, ctx, P2, A, calls, stored, fields, downloads };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

test('a temporary password leads to "Set your password", not into the app', async () => {
  const t = load({ mustChangePassword: true });
  const go = await t.BR.signIn('teacher', 'SCH0001TS0007', 'Kp7mQ2');
  assert.equal(go, false);
  assert.equal(t.A.scr, 'setpw');
  assert.deepEqual(t.P2.entered, []);
  // No school data asked for, and the session is never stored (tab or phone).
  assert.ok(t.calls.every((c) => !c.url.includes('/schools/')));
  assert.ok(t.stored.every((v) => !v.includes('rt1')));
  // The step is drawn from the design's sign-in parts.
  const view = t.P2.AS.setpw();
  assert.equal(view.title, 'Set your password');
  assert.match(view.body, /f-np/);
  assert.match(view.dock, /\[next\]/);
});

test('the new password is checked, then sent once; the app opens after the change', async () => {
  const t = load({ mustChangePassword: true });
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'Kp7mQ2');

  t.fields['f-np'] = 'short';
  t.fields['f-np2'] = 'short';
  assert.equal(t.BR.aNext(), true);
  assert.match(t.A.err.np, /10 to 128/);

  t.fields['f-np'] = 'my-own-password-1';
  t.fields['f-np2'] = 'my-own-password-2';
  t.BR.aNext();
  assert.match(t.A.err.np2, /match/);
  assert.ok(t.calls.every((c) => c.url !== '/v1/me/password'));

  t.fields['f-np2'] = 'my-own-password-1';
  t.BR.aNext();
  await tick();
  await tick();
  const change = t.calls.filter((c) => c.url === '/v1/me/password');
  assert.deepEqual(change, [
    {
      method: 'POST',
      url: '/v1/me/password',
      body: { currentPassword: 'Kp7mQ2', newPassword: 'my-own-password-1' },
    },
  ]);
  assert.deepEqual(t.P2.entered, ['teacher']);
  // Now a normal session: stored, and nothing of the passwords kept on the page.
  assert.ok(t.stored.some((v) => v.includes('rt1')));
  assert.ok(t.stored.every((v) => !v.includes('Kp7mQ2') && !v.includes('my-own-password')));
  assert.equal(t.A.np, undefined);
});

test('a normal password signs straight in (no extra step)', async () => {
  const t = load({ mustChangePassword: false });
  const go = await t.BR.signIn('teacher', 'SCH0001TS0007', 'my-own-password-1');
  assert.notEqual(go, false);
  assert.notEqual(t.A.scr, 'setpw');
});

test('Download credentials writes the shown details to a file, without calling the API', async () => {
  const t = load({ mustChangePassword: false });
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'my-own-password-1');
  const before = t.calls.length;

  // Admin adding a teacher: the Login details card of the request screen.
  t.ctx.S = {
    role: 'admin',
    req: { n: 'Ravi Patil', role: 'Teacher', rec: { u: 'SCH0001TS0008', pw: 'Wm4tQz' } },
  };
  assert.equal(t.BR.act1('rqdl'), true);
  // Principal adding a Vice Principal: the Credentials created screen.
  t.P2.getCR = () => ({ n: 'Meera K', role: 'Vice Principal', u: 'SCH0001VP0001', pw: 'Hy7pRk' });
  assert.equal(t.BR.act2('credDl'), true);
  // A password reset screen offers no download.
  t.P2.getCR = () => ({
    n: 'Meera K',
    role: 'Vice Principal',
    u: 'SCH0001VP0001',
    pw: 'Jn3sXa',
    reset: 1,
  });
  t.BR.act2('credDl');

  assert.equal(t.calls.length, before, 'no request to the API');
  assert.deepEqual(
    t.downloads.map((d) => d.name),
    ['SCH0001TS0008-login.txt', 'SCH0001VP0001-login.txt'],
  );
  const text = await t.downloads[0].blob.text();
  for (const line of [
    'School ID: SCH0001',
    'School: Sunrise School',
    'Name: Ravi Patil',
    'Role: Teacher',
    'Username: SCH0001TS0008',
    'Initial password: Wm4tQz',
  ]) {
    assert.ok(text.includes(line), line);
  }
});

test('a language picked on the sign-in screen is saved to the account, not replaced by it', async () => {
  const t = load({ mustChangePassword: false, me: { ...ME, preferredLanguage: 'en' } });
  const applied = [];
  t.ctx.I18N = { fromServer: (l) => applied.push(l) };
  t.BR.savePreferredLanguage('mr'); // signed out: kept for this visit, no API call
  assert.ok(t.calls.every((c) => c.url !== '/v1/me/preferences'));
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'my-own-password-1');
  const saved = t.calls.filter((c) => c.url === '/v1/me/preferences');
  assert.deepEqual(saved, [
    { method: 'PATCH', url: '/v1/me/preferences', body: { preferredLanguage: 'mr' } },
  ]);
  assert.deepEqual(applied, []);
});

test('with no pick on the sign-in screen, the account language is applied', async () => {
  const t = load({ mustChangePassword: false, me: { ...ME, preferredLanguage: 'hi' } });
  const applied = [];
  t.ctx.I18N = { fromServer: (l) => applied.push(l) };
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'my-own-password-1');
  assert.deepEqual(applied, ['hi']);
  assert.ok(t.calls.every((c) => c.url !== '/v1/me/preferences'));
});

test('names and other API text arrive HTML-escaped; sign-in tokens are kept as sent', async () => {
  const evil = '<img src=x onerror=alert(1)>';
  const t = load({
    mustChangePassword: false,
    me: {
      ...ME,
      fullName: evil,
      schools: [{ ...ME.schools[0], name: `"${evil}` }],
    },
  });
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'my-own-password-1');
  const saved = t.stored.at(-1);
  assert.ok(!saved.includes('<img'), saved);
  assert.ok(saved.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(saved.includes('&quot;&lt;img'));
  assert.ok(saved.includes('"rt":"rt1"'));
});
