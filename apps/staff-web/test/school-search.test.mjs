// Principal registration "Where is your school?" / "Select your school" against the UDISE
// directory: src/bridge.js in a sandbox with a fake API (no page, no network).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8');
const STATES = [{ stateCode: 27, state: 'Maharashtra' }];
const row = (udiseCode, name, extra = {}) => ({
  udiseCode,
  name,
  state: 'Maharashtra',
  district: 'Pune',
  block: 'Haveli',
  board: 'State Board',
  management: 'Department of Education',
  ...extra,
});

function load(reply) {
  const calls = [];
  const bodies = [];
  const logs = [];
  const toasts = [];
  const ctx = {
    console: { log: (m) => logs.push(m) },
    setTimeout,
    clearTimeout,
    Promise,
    location: { hostname: 'localhost' },
    S: { role: null },
    history: { replaceState() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { addEventListener() {}, documentElement: { style: {} } },
    fetch: async (url, init) => {
      calls.push(url);
      bodies.push(init && init.body);
      const [status, body] = reply(url);
      return { status, ok: status < 400, text: async () => JSON.stringify(body) };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  ctx.__P2 = { toast: (m) => toasts.push(m) };
  return { BR: ctx.BR, calls, bodies, logs, toasts };
}

const api = (url) => {
  if (url === '/v1/school-directory/states') return [200, { items: STATES }];
  if (url === '/v1/school-directory/states/27/districts') return [200, { items: ['Pune'] }];
  if (url === '/v1/school-directory/states/27/districts/Pune/blocks')
    return [200, { items: ['Haveli', 'Mulshi'] }];
  if (url.startsWith('/v1/school-directory?') && url.includes('q=broad'))
    return [400, { error: { code: 'query_too_broad', message: 'Too many matches.' } }];
  if (url.startsWith('/v1/school-directory?') && url.includes('q=slow'))
    return [429, { error: { code: 'too_many_requests', message: 'ThrottlerException' } }];
  if (url.startsWith('/v1/school-directory?') && url.includes('q='))
    return [
      200,
      {
        items: [
          row('27250100103', 'Zilla Parishad School Wagholi', {
            village: 'Lonikand',
            pincode: 412216,
          }),
        ],
      },
    ];
  if (url.startsWith('/v1/school-directory?'))
    return [200, { items: [row('27250100101', 'Adarsh Vidyalaya', { block: null, board: null })] }];
  return [404, {}];
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('State, District and Taluka (blocks) come from the API; City and Village stay empty', async () => {
  const t = load(api);
  await t.BR.loadStates();
  const loc = { state: '', district: '', taluka: '', city: '', village: '' };
  assert.deepEqual([...t.BR.locOpts('state', loc, () => {})], ['Maharashtra']);
  assert.deepEqual([...t.BR.locOpts('district', loc, () => {})], []); // no state yet

  loc.state = 'Maharashtra';
  let redraws = 0;
  assert.deepEqual([...t.BR.locOpts('district', loc, () => redraws++)], []); // loading
  await wait(0);
  assert.equal(redraws, 1);
  assert.deepEqual([...t.BR.locOpts('district', loc, () => {})], ['Pune']);

  loc.district = 'Pune';
  t.BR.locOpts('taluka', loc, () => {});
  await wait(0);
  assert.deepEqual([...t.BR.locOpts('taluka', loc, () => {})], ['Haveli', 'Mulshi']);
  assert.deepEqual([...t.BR.locOpts('city', loc, () => {})], []);
  assert.deepEqual([...t.BR.locOpts('village', loc, () => {})], []);
  // Each list is asked for once.
  assert.equal(t.calls.filter((u) => u.endsWith('/districts')).length, 1);
});

test('the place lists its first 50 schools, filtered by block only when a taluka is chosen', async () => {
  const t = load(api);
  await t.BR.loadStates();
  await t.BR.loadSchools({ state: 'Maharashtra', district: 'Pune', taluka: '' });
  assert.equal(t.calls.at(-1), '/v1/school-directory?stateCode=27&district=Pune&limit=50');
  // Mapped onto the design's school rows: name + place, board line, UDISE code.
  assert.deepEqual(
    { ...t.BR.schoolList()[0] },
    {
      base: 'Adarsh Vidyalaya',
      n: 'Adarsh Vidyalaya, Pune', // no village, no block: the district
      b: 'Department of Education', // no board: the management; no PIN part without a pincode
      u: '27250100101',
    },
  );

  await t.BR.loadSchools({ state: 'Maharashtra', district: 'Pune', taluka: 'Haveli' });
  assert.equal(
    t.calls.at(-1),
    '/v1/school-directory?stateCode=27&district=Pune&block=Haveli&limit=50',
  );
  assert.match(t.logs.at(-1), /^\[school-search\] q= took \d+ ms$/);
});

test('typing searches after 300 ms, once, from 2 letters or digits; shorter shows the first page again', async () => {
  const t = load(api);
  await t.BR.loadStates();
  const loc = { state: 'Maharashtra', district: 'Pune', taluka: '' };
  await t.BR.loadSchools(loc);
  const before = t.calls.length;
  let done = 0;
  for (const text of ['w', 'wa', 'wag', 'wagh'])
    // "wa" alone would search: only the last runs
    t.BR.searchSchools(loc, text, () => done++, assert.fail);
  await wait(100);
  assert.equal(t.calls.length, before); // still waiting
  await wait(300);
  assert.equal(t.calls.length, before + 1);
  assert.match(t.calls.at(-1), /&q=wagh&limit=50$/);
  assert.equal(done, 1);
  const hit = t.BR.schoolList()[0];
  assert.equal(hit.u, '27250100103');
  assert.equal(hit.n, 'Zilla Parishad School Wagholi, Lonikand'); // village before block
  assert.equal(hit.b, 'State Board · PIN 412216');
  assert.match(t.logs.at(-1), /^\[school-search\] q=wagh took \d+ ms$/);

  t.BR.searchSchools(loc, ' w. ', () => done++, assert.fail); // one letter after normalizing
  await wait(350);
  assert.equal(t.calls.length, before + 1); // no request
  assert.equal(t.BR.schoolList()[0].u, '27250100101'); // first page again
  assert.equal(done, 2);

  t.BR.searchSchools(loc, 'J.D', () => done++, assert.fail); // 2 is enough inside a district
  await wait(350);
  assert.equal(t.calls.length, before + 2);
  assert.match(t.calls.at(-1), /&q=J\.D&limit=50$/);
});

test('query_too_broad and 429 go to the error toast', async () => {
  const t = load(api);
  await t.BR.loadStates();
  const loc = { state: 'Maharashtra', district: 'Pune', taluka: '' };
  const errors = [];
  t.BR.searchSchools(loc, 'broad', assert.fail, (m) => errors.push(m));
  await wait(350);
  t.BR.searchSchools(loc, 'slow', assert.fail, (m) => errors.push(m));
  await wait(350);
  assert.deepEqual(errors, [
    'Too many matches.',
    'Too many searches. Wait a minute and try again.',
  ]);
});

test('Continue with a UDISE school submits its UDISE code; 409s get clear toast text', async () => {
  const replies = [
    [201, { submittedAt: '2026-12-04T10:00:00.000Z' }],
    [409, { error: { code: 'already_registered', message: 'raw' } }],
    [409, { error: { code: 'request_pending', message: 'raw' } }],
  ];
  // The bridge asks /auth/options once at load (OTP on or off); the queue is for the submissions.
  const t = load((url) => (url === '/v1/auth/options' ? [200, { otp: true }] : replies.shift()));
  const A = { name: 'Asha', school: { u: '27250100101' }, newSchool: null };
  const date = await t.BR.submitRegistration(A);
  assert.equal(t.calls.at(-1), '/v1/me/school-verification-requests');
  assert.deepEqual(JSON.parse(t.bodies.at(-1)), {
    principalName: 'Asha',
    udiseCode: '27250100101',
  });
  assert.match(date, /2026/);
  await assert.rejects(t.BR.submitRegistration(A), (m) => /already registered on the app/.test(m));
  await assert.rejects(t.BR.submitRegistration(A), (m) => /already have a request waiting/.test(m));
});
