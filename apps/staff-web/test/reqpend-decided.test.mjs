// Round 1 (bugs 6, 8): the Admin's "Request pending" screen follows the Principal's decision in
// live mode, and stays the design's own screen when the API is off.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPage } from '../scripts/page.mjs';

const { page } = buildPage();
const start = page.indexOf("V['reqpend']=function(){");
const end = page.indexOf('function credText(', start);
const src = page.slice(start, end);

function view(live, status) {
  const V = {};
  const req = { id: 'R1', n: 'Asha', role: 'Teacher', again: 'Teacher', rec: { u: 'U', pw: 'P' } };
  const a = { id: 'R1', status, by: 'Round Admin', decidedBy: 'Anita Sharma', date: 'today' };
  new Function('V', 'S', 'APPROVALS', 'BR', 'ic', 'esc', 'sec', 'kv', 'st', src)(
    V,
    { req },
    [a],
    { live },
    (n) => `<i>${n}</i>`,
    String,
    (t) => t,
    () => '',
    (c, t) => t,
  );
  return V.reqpend().body;
}

test('approved in live mode: approved heading, real requester, no pending notes', () => {
  const b = view(true, 'approved');
  assert.match(b, /Request approved/);
  assert.match(b, /Submitted by Round Admin/);
  assert.match(b, /<li class="done"><h3>Approved<\/h3><p>Anita Sharma/);
  assert.match(b, /They can sign in now\./);
  assert.doesNotMatch(b, /Request pending|Kavita Joshi|Pending tag|Waiting for Principal/);
});

test('rejected in live mode', () => {
  const b = view(true, 'rejected');
  assert.match(b, /Request rejected/);
  assert.match(b, /<h3>Rejected<\/h3>/);
});

test('API off: the design screen, unchanged', () => {
  const b = view(false, 'approved');
  assert.match(b, /Request pending/);
  assert.match(b, /Submitted by Kavita Joshi/);
  assert.match(b, /Pending tag/);
});
