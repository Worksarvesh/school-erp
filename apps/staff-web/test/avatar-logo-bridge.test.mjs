// Pilot 2026-12-15: default vector avatars per gender (unknown -> other) in the staff role colours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');

test('avatarSvg: three distinct originals, role shirt colours, unknown gender -> other', () => {
  const ctx = {
    console,
    setTimeout,
    Promise,
    fetch: async () => ({ status: 204, ok: true, text: async () => '' }),
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      addEventListener() {},
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      documentElement: { style: {} },
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  const svg = ctx.BR.avatarSvg;
  const [m, f, o] = ['male', 'female', 'other'].map((g) => svg(g, 'teacher', 36));
  assert.notEqual(m, f);
  assert.notEqual(m, o);
  assert.notEqual(f, o);
  assert.equal(svg(undefined, 'teacher', 36), o);
  assert.match(svg('male', 'principal', 36), /#8A2D43/);
  assert.match(svg('female', 'student', 36), /#4B18AA/);
  assert.match(m, /^<svg viewBox="0 0 64 64" width="36" height="36"/);
});
