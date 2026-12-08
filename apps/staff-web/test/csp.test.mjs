// The staff web CSP (scripts/csp.mjs) for the built page and bridge.js (security hardening M5).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contentSecurityPolicy, pageScripts } from '../scripts/csp.mjs';
import { buildPage } from '../scripts/page.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const { page } = buildPage(); // what the build writes to dist/index.html, from the current design
const bridge = read('../src/bridge.js');
const csp = contentSecurityPolicy(page, bridge);
const directive = (name) => csp.split('; ').find((d) => d.startsWith(`${name} `));

test('no eval, no inline <script> by default, no framing, no plugins, no <base>', () => {
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.doesNotMatch(directive('script-src'), /unsafe-inline/);
  assert.equal(directive('frame-ancestors'), "frame-ancestors 'none'");
  assert.equal(directive('object-src'), "object-src 'none'");
  assert.equal(directive('base-uri'), "base-uri 'none'");
});

test('every inline script of the page and its embedded pages is hashed', () => {
  const scripts = pageScripts(page, bridge);
  assert.ok(scripts.length >= 5);
  for (const s of scripts) {
    const hash = `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
    assert.ok(directive('script-src').includes(hash));
  }
});

test('an injected inline script is not allowed', () => {
  const injected = 'alert(1)';
  const hash = createHash('sha256').update(injected, 'utf8').digest('base64');
  assert.ok(!directive('script-src').includes(hash));
});
