// Play Store finding 6: a sleeping server (502/503 or a timeout) gets one retry and a calm note.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const ME = {
  id: 'u1',
  fullName: 'Asha Rao',
  schools: [{ schoolId: 's1', code: 'sch0001', name: 'Sunrise School', roles: ['teacher'] }],
};

/** `answers`: what each sign-in call does in turn ('503', 'abort' or 'ok'); other calls answer. */
function load(answers) {
  const calls = [];
  const toasts = [];
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    Promise,
    AbortController,
    S: { role: null },
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      addEventListener() {},
      getElementById: () => null,
      documentElement: { style: {} },
    },
    fetch: async (url, init) => {
      calls.push({ method: init.method, url, timeoutSignal: !!init.signal });
      const a =
        url === '/v1/auth/login'
          ? (answers[calls.filter((c) => c.url === url).length - 1] ?? 'ok')
          : 'ok';
      if (a === 'abort') {
        // No answer until the bridge's own timer aborts the call.
        return new Promise((_, reject) =>
          init.signal.addEventListener('abort', () => reject(new Error('aborted'))),
        );
      }
      if (a === '503') return { status: 503, ok: false, text: async () => '<html>waking</html>' };
      const reply =
        url === '/v1/auth/login'
          ? { accessToken: 'at1', refreshToken: 'rt1', mustChangePassword: false }
          : url === '/v1/me'
            ? ME
            : null;
      return { status: 200, ok: true, text: async () => JSON.stringify(reply) };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = {
    A: { err: {} },
    AS: {},
    aEnter() {},
    renderAuth() {},
    toast: (m) => toasts.push(m),
    getCR: () => null,
  };
  ctx.BR.COLD.delayMs = 0;
  ctx.BR.COLD.firstMs = 5;
  ctx.BR.hydrate = async () => {};
  ctx.BR.boot(() => {});
  return { BR: ctx.BR, calls, toasts };
}

const NOTE = 'Connecting to your school… this can take a minute';

test('a 503 at sign-in is retried once with the connecting note, then signs in', async () => {
  const t = load(['503']);
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'Kp7mQ2');
  const logins = t.calls.filter((c) => c.url === '/v1/auth/login');
  assert.equal(logins.length, 2);
  assert.deepEqual(t.toasts, [NOTE]);
});

test('a timed-out sign-in is retried once', async () => {
  const t = load(['abort']);
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'Kp7mQ2');
  assert.equal(t.calls.filter((c) => c.url === '/v1/auth/login').length, 2);
});

test('a second 503 is not retried again: the error reaches the screen', async () => {
  const t = load(['503', '503', '503']);
  await t.BR.signIn('teacher', 'SCH0001TS0007', 'Kp7mQ2').catch(() => undefined);
  assert.equal(t.calls.filter((c) => c.url === '/v1/auth/login').length, 2);
});
