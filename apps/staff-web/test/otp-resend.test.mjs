// Principal OTP resend in the live app: the bridge passes on the API's wait, the patched Resend
// asks the API for a new code, and the design's own timer (taken from the patched design) starts at
// 0:40 and offers "Resend OTP" only at 0:00, in English, Hindi and Marathi.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { OTP_RESEND_COOLDOWN_SECONDS } from '../../../packages/shared-types/src/otp.ts';
import { JS_PATCHES } from '../src/patches.mjs';
import { i18nData } from '../scripts/i18n-data.mjs';

const bridge = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const design = JS_PATCHES.reduce(
  (src, p) => src.split(p.find).join(p.replace),
  readFileSync(new URL('../../../design/school-app-v2.html', import.meta.url), 'utf8').replace(
    /\r\n/g,
    '\n',
  ),
);
const i18n = readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
const data = i18nData();

/** The first match of `re` in the patched design (its sign-in code is in there twice). */
function piece(re) {
  const m = design.match(re);
  assert.ok(m, `not found in the patched design: ${re}`);
  return m[1] ?? m[0];
}
const RS_HTML = piece(/function rsHtml\(\)\{[^\n]*?\}(?=\n)/);
const TICK = piece(/setInterval\((function\(\)\{if\(S\.role\|\|A\.scr!=='p-otp'[^\n]*?\}),1000\)/);
const RESEND = piece(/if\(a==='resend'&&BR\.live\)\{.*?return true\}/);

/** src/bridge.js in a sandbox whose API answers POST /auth/otp/request with `reply`. */
function loadBridge(reply) {
  const ctx = {
    console,
    setTimeout,
    Promise,
    S: { role: null },
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { addEventListener() {}, documentElement: { style: {} } },
    fetch: async () => ({
      status: reply.status,
      ok: reply.status < 300,
      text: async () => JSON.stringify(reply.body ?? {}),
    }),
  };
  ctx.window = ctx;
  vm.runInNewContext(bridge, ctx);
  return ctx.BR;
}

test('the bridge: a sent code gives null, otp_resend_too_soon gives the seconds left', async () => {
  assert.equal(
    await loadBridge({ status: 202, body: { expiresInSeconds: 300 } }).otpRequest('9'),
    null,
  );
  const tooSoon = {
    status: 429,
    body: { error: { code: 'otp_resend_too_soon', message: 'Wait', retryAfterSeconds: 12 } },
  };
  assert.equal(await loadBridge(tooSoon).otpRequest('9'), 12);
  const other = {
    status: 429,
    body: { error: { code: 'too_many_requests', message: 'Too many attempts, try again later' } },
  };
  await assert.rejects(loadBridge(other).otpRequest('9'), /Too many attempts/);
});

/** The patched Resend handler and the design's timer in a page, translated into `lang`. */
function signInPage(lang, otpRequest) {
  const dom = new JSDOM('<!DOCTYPE html><body><div id="app"><p id="rs"></p></div></body>', {
    runScripts: 'outside-only',
    url: 'http://localhost/',
  });
  const w = dom.window;
  w.localStorage.setItem('app.language', lang);
  w.I18N_DATA = data;
  w.eval(i18n);
  const toasts = [];
  Object.assign(w, {
    S: { role: null },
    A: { scr: 'p-otp', rs: 0, otp: '', err: {}, phone: '9876543210' },
    BR: { live: true, otpRequest },
    $: (sel) => w.document.querySelector(sel),
    aPhone: (p) => '+91 ' + p,
    toast: (m) => toasts.push(m),
  });
  w.eval(`${RS_HTML};
    function renderAuth(){ $('#rs').innerHTML = rsHtml() }
    var tick = ${TICK};
    function resend(a){ ${RESEND} }`);
  w.renderAuth();
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return { w, toasts, settle, text: () => w.document.getElementById('rs').textContent.trim() };
}

const WAIT = { en: 'Resend OTP in ', hi: ' में OTP दोबारा भेजें', mr: ' मध्ये OTP पुन्हा पाठवा' };

for (const lang of ['en', 'hi', 'mr']) {
  test(`${lang}: Resend asks the API, the timer starts at 0:40 and Resend returns only at 0:00`, async () => {
    let calls = 0;
    const p = signInPage(lang, async () => (calls++, null));
    const button = () => p.w.document.querySelector('[data-aact="resend"]');
    assert.ok(button(), 'Resend is offered once the timer is at 0:00');

    p.w.resend('resend');
    await p.settle();
    assert.equal(calls, 1);
    assert.equal(p.w.A.rs, OTP_RESEND_COOLDOWN_SECONDS);
    assert.equal(p.toasts.length, 1);
    assert.ok(p.text().includes('0:40'), p.text());
    if (lang !== 'en') assert.ok(!p.text().includes('Resend OTP in'), `untranslated: ${p.text()}`);
    assert.ok(p.text().includes(WAIT[lang].trim()), p.text());
    assert.equal(button(), null);

    for (let i = 0; i < 39; i++) p.w.tick();
    await p.settle();
    assert.ok(p.text().includes('0:01'), p.text());
    assert.equal(button(), null, 'no Resend before 0:00');

    p.w.tick();
    await p.settle();
    assert.ok(button(), 'Resend is offered at 0:00');
  });
}

test('when the API says it is too soon, the timer starts at the seconds it gives, with no "sent" toast', async () => {
  const p = signInPage('en', async () => 12);
  p.w.resend('resend');
  await p.settle();
  assert.equal(p.w.A.rs, 12);
  assert.ok(p.text().includes('0:12'), p.text());
  assert.deepEqual(p.toasts, []);
});

// Public staging (OTP_PROVIDER=disabled): the Principal signs in with email and password.
const tick = () => new Promise((r) => setTimeout(r, 0));

test('the bridge reads GET /auth/options: OTP off only when the API says so', async () => {
  const off = loadBridge({ status: 200, body: { otp: false } });
  const on = loadBridge({ status: 200, body: { otp: true } });
  const down = loadBridge({ status: 503, body: {} });
  await tick();
  assert.equal(off.otpOff, true);
  assert.equal(on.otpOff, false);
  assert.equal(down.otpOff, false); // unknown: the design's phone flow, as before
});

test('Principal: the password screen when OTP is off, the phone screen when it is on', () => {
  const route = new Function(
    'A',
    'b',
    'BR',
    'ago',
    piece(/if\(b=t\.closest\('\[data-arole\]'\)\)\{(.*?)return true\}/),
  );
  const go = (role, otpOff) => {
    let to;
    route({}, { dataset: { arole: role } }, { otpOff }, (s) => (to = s));
    return to;
  };
  assert.equal(go('principal', true), 'login');
  assert.equal(go('principal', false), 'p-phone');
  assert.equal(go('admin', true), 'login');
});

test('Principal password sign-in takes an email; other roles still need a school username', () => {
  const check = new Function(
    'A',
    'A_DEMO',
    'E',
    piece(
      /(if\(!A\.user\)E\.user='Enter your username\.';else if\(A\.role==='principal'.*?;)if\(!pw\)/,
    ),
  );
  const error = (role, user) => {
    const E = {};
    check({ role, user }, { admin: 'SCH0001A0001' }, E);
    return E.user;
  };
  assert.equal(error('principal', 'priya@school.in'), undefined);
  assert.match(error('principal', 'SCH0001A0001'), /email address/);
  assert.equal(error('admin', 'SCH0001A0001'), undefined);
  assert.match(error('admin', 'priya@school.in'), /Usernames look like SCH0001A0001/);
});
