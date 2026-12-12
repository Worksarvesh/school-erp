// Play Store finding 8: Profile → Delete account asks first, then files POST /v1/me/deletion-request.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');

test('Delete account: confirmation sheet, then one POST and a toast with the timelines', async () => {
  const calls = [];
  const sheets = [];
  const toasts = [];
  let closed = 0;
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    Promise,
    AbortController,
    S: { role: 'principal' },
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      addEventListener() {},
      getElementById: () => null,
      querySelector: () => null,
      documentElement: { style: {} },
    },
    fetch: async (url, init) => {
      calls.push({ method: init.method, url });
      return { status: 200, ok: true, text: async () => '{"id":"r1","status":"pending"}' };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = {
    sheet: (h) => sheets.push(h),
    closeSheet: () => closed++,
    toast: (m) => toasts.push(m),
  };

  assert.equal(ctx.BR.act2('lvDelAcct'), true);
  assert.equal(sheets.length, 1);
  assert.match(sheets[0], /Request deletion/);
  assert.match(sheets[0], /within 7 days.*within 30 days/);
  const deletions = () => calls.filter((c) => c.url === '/v1/me/deletion-request');
  assert.equal(deletions().length, 0, 'nothing is sent before the user confirms');

  assert.equal(ctx.BR.act2('lvDelAcctY'), true);
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(
    deletions().map((c) => c.method),
    ['POST'],
  );
  assert.equal(closed, 1);
  assert.match(toasts.at(-1), /Request received/);
});
