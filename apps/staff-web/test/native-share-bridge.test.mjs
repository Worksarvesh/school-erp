// Play Store findings 10 and 11: in the School App WebView, login details go to the phone's share
// sheet (no blob: download, no navigator.share); in a browser nothing changes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');

function load(inApp) {
  const posted = [];
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    Promise,
    AbortController,
    S: { role: 'admin', cred: { n: 'Asha', role: 'Teacher', u: 'sch0001ts0001', p: 'x' } },
    BRAND: { name: 'Schoolzza' },
    credText: (c) => `login for ${c.n}: ${c.u}`,
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { addEventListener() {}, getElementById: () => null, documentElement: { style: {} } },
    fetch: async () => ({ status: 200, ok: true, text: async () => 'null' }),
  };
  if (inApp) ctx.ReactNativeWebView = { postMessage: (m) => posted.push(JSON.parse(m)) };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  return { BR: ctx.BR, posted };
}

test('in the app: "More" share opens the native share sheet', () => {
  const { BR, posted } = load(true);
  assert.equal(BR.act1('crsh:more'), true);
  assert.deepEqual(posted, [
    { type: 'share', title: 'Schoolzza login', text: 'login for Asha: sch0001ts0001' },
  ]);
});

test('in a browser: the design keeps its own share and download', () => {
  const { BR, posted } = load(false);
  assert.equal(BR.act1('crsh:more'), false);
  assert.equal(BR.nativeShare('a.txt', 'x'), false);
  assert.deepEqual(posted, []);
});
