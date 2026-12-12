// Run with `pnpm --filter school-app test` (node --test; Node 24 strips the TypeScript types).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { decideNavigation, isSameOrigin, originOf, restoreSessionScript } from './navigation.ts';

const APP = 'https://staff.example.in';

test('the app origin itself loads, whatever the path, case or explicit default port', () => {
  for (const url of [
    'https://staff.example.in',
    'https://staff.example.in/',
    'https://staff.example.in/#login/admin',
    'https://staff.example.in?x=1',
    'HTTPS://Staff.Example.IN/a',
    'https://staff.example.in:443/',
  ]) {
    assert.equal(decideNavigation(url, APP), 'load', url);
  }
});

test('look-alike hosts are never treated as the app (startsWith would have passed them)', () => {
  for (const url of [
    'https://staff.example.in.attacker.tld/',
    'https://staff.example.in.attacker.tld',
    'https://staff.example.inx/',
    'https://evil-staff.example.in/',
    'https://xstaff.example.in/',
  ]) {
    assert.equal(isSameOrigin(url, APP), false, url);
    assert.equal(decideNavigation(url, APP), 'external', url);
  }
});

test('user info tricks are refused', () => {
  // The real host of these is evil.example (or unparseable): never the app.
  for (const url of [
    'https://staff.example.in@evil.example/',
    'https://staff.example.in:443@evil.example/',
    'https://user:pw@staff.example.in/',
    'https://staff.example.in\\@evil.example/',
  ]) {
    assert.equal(isSameOrigin(url, APP), false, url);
    assert.equal(decideNavigation(url, APP), 'block', url);
  }
});

test('another scheme or port is another origin', () => {
  assert.equal(isSameOrigin('http://staff.example.in/', APP), false);
  assert.equal(isSameOrigin('https://staff.example.in:8443/', APP), false);
  assert.equal(isSameOrigin('https://staff.example.in:0443/', APP), true);
  assert.equal(isSameOrigin('http://10.0.2.2:5180/x', 'http://10.0.2.2:5180'), true);
  assert.equal(isSameOrigin('http://10.0.2.2:5181/x', 'http://10.0.2.2:5180'), false);
  assert.equal(isSameOrigin('http://10.0.2.2/x', 'http://10.0.2.2:5180'), false);
  assert.equal(originOf('https://staff.example.in:99999/'), null);
  assert.equal(originOf('https://staff.example.in./'), null);
});

test('other sites open outside; other schemes are refused', () => {
  assert.equal(decideNavigation('https://wa.me/?text=hi', APP), 'external');
  assert.equal(decideNavigation('http://example.com/', APP), 'external');
  for (const url of [
    'data:text/html,<script>alert(1)</script>',
    'javascript:alert(1)',
    'file:///data/data/com.schoolerp.school/x',
    'intent://scan/#Intent;scheme=zxing;end',
    'tel:+919800000000',
    'mailto:a@b.c',
    'sms:?body=x',
    'content://x',
  ]) {
    assert.equal(decideNavigation(url, APP), 'block', url);
  }
});

test("blob: loads only for the app's own blobs; empty frames load", () => {
  assert.equal(decideNavigation('blob:https://staff.example.in/3b2f', APP), 'load');
  assert.equal(decideNavigation('blob:https://staff.example.in.attacker.tld/3b2f', APP), 'block');
  assert.equal(decideNavigation('blob:null/3b2f', APP), 'block');
  assert.equal(decideNavigation('about:blank', APP), 'load');
  assert.equal(decideNavigation('about:srcdoc', APP), 'load');
});

/** Runs the injected script in a fake page at `origin` and returns what it stored. */
function runRestore(origin, saved = '{"rt":"secret-refresh","role":"admin"}') {
  const store = new Map();
  const sessionStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  vm.runInNewContext(restoreSessionScript(saved, APP, 'bc-session'), {
    window: { location: { origin } },
    sessionStorage,
  });
  return store.get('bc-session');
}

test('the refresh token is injected only into the exact app origin', () => {
  assert.match(runRestore('https://staff.example.in'), /secret-refresh/);
  for (const origin of [
    'https://staff.example.in.attacker.tld',
    'http://staff.example.in',
    'https://staff.example.in:8443',
    'null',
  ]) {
    assert.equal(runRestore(origin), undefined, origin);
  }
});

test('the Render staging origin (device testing) loads; other onrender.com apps do not', () => {
  const RENDER = 'https://school-erp-staff-web.onrender.com';
  assert.equal(originOf(RENDER), RENDER);
  for (const url of [RENDER, `${RENDER}/`, `${RENDER}/#login/admin`, `blob:${RENDER}/1f2e`]) {
    assert.equal(decideNavigation(url, RENDER), 'load', url);
  }
  // Every Render service shares onrender.com: the API and anyone else's app are other origins.
  for (const url of [
    'https://school-erp-api.onrender.com/v1',
    'https://school-erp-staff-web-evil.onrender.com/',
    'https://onrender.com/',
  ]) {
    assert.equal(decideNavigation(url, RENDER), 'external', url);
  }
  assert.equal(isSameOrigin('http://school-erp-staff-web.onrender.com/', RENDER), false);
});

test('a 5xx for the app page shows "Try again"; 4xx and other sites do not', async () => {
  const { showsTryAgain } = await import('./navigation.ts');
  assert.equal(showsTryAgain({ statusCode: 502, url: `${APP}/` }, APP), true);
  assert.equal(showsTryAgain({ statusCode: 503, url: `${APP}/#home` }, APP), true);
  assert.equal(showsTryAgain({ statusCode: 500, url: APP }, APP), true);
  assert.equal(showsTryAgain({ statusCode: 404, url: `${APP}/x` }, APP), false);
  assert.equal(showsTryAgain({ statusCode: 503, url: 'https://evil.example/' }, APP), false);
});
