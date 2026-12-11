// Messaging and groups are not in V1: live mode must not show the prototype's sample groups.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPage } from '../scripts/page.mjs';

const { page } = buildPage();
const guard = 'if(BR.live)return {title:';

test('every Messages/Community page returns Coming soon in live mode, design code otherwise', () => {
  for (const k of [
    "V['comm']=function(){",
    "V['smsgs']=function(){",
    "V['teacher.msgs']=function(){",
  ]) {
    const at = page.indexOf(k + guard);
    assert.ok(at > 0, `${k} guarded by BR.live`);
    assert.match(page.slice(at, at + 260), /Coming soon/);
  }
  assert.ok(
    page.includes("BR.live?'':row({ico:'msg',t:'Messages',d:'Text-only groups with staff'"),
  );
});
