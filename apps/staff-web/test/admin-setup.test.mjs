// Round 1, track A: Admin setup screens. The class setup page (embedded in the design as CLSSRC)
// has labelled student counts, compact subject chips and every text through the staff i18n
// dictionary; staff timings follow the school timing; no Hinglish is left in the staff web.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { i18nData } from '../scripts/i18n-data.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const design = read('../../../design/school-app-v2.html');
const i18nSource = read('../src/i18n.js');
const embedded = (name) =>
  Buffer.from(new RegExp(`var ${name}='([A-Za-z0-9+/=]+)'`).exec(design)[1], 'base64').toString();

/** The class page in a jsdom whose parent window translates like the school app. */
function classPage(lang) {
  const host = new JSDOM('<!DOCTYPE html><body><div id="app"></div></body>', {
    runScripts: 'outside-only',
    url: 'http://localhost/',
  }).window;
  host.localStorage.setItem('app.language', lang);
  host.I18N_DATA = i18nData();
  host.eval(i18nSource);
  const seen = new Set();
  const parent = {
    I18N: {
      translate: (s) => {
        seen.add(s);
        return host.I18N.translate(s);
      },
    },
  };
  const dom = new JSDOM(embedded('CLSSRC'), {
    runScripts: 'dangerously',
    beforeParse: (w) => {
      Object.defineProperty(w, 'parent', { value: parent });
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.confirm = () => true;
    },
  });
  return { doc: dom.window.document, win: dom.window, seen };
}
const click = (el) =>
  el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));
const tick = (doc, sel) => {
  const el = doc.querySelector(sel);
  el.checked = !el.checked;
  el.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true }));
};

test('sections are chips, each ticked section has a labelled "Students" field', () => {
  const { doc } = classPage('en');
  tick(doc, '[data-c="0"]');
  tick(doc, '[data-s="0,-1,1"]');
  assert.equal(doc.querySelectorAll('.row .secs .chip').length >= 4, true);
  const stu = doc.querySelector('.stu');
  assert.match(stu.textContent, /Students/);
  const inputs = stu.querySelectorAll('input.n');
  assert.equal(inputs.length, 2);
  assert.equal(inputs[0].type, 'number');
  assert.equal(inputs[0].placeholder, 'e.g. 40');
  assert.match(inputs[0].getAttribute('aria-label'), /Students in section A/);
});

test('a student count must be a whole number from 1 to 200, in plain English', () => {
  const { doc } = classPage('en');
  tick(doc, '[data-c="0"]');
  const err = () => {
    click(doc.querySelector('#next'));
    return doc.querySelector('#err').textContent;
  };
  assert.match(err(), /Please fix 1 issue/);
  assert.match(
    err(),
    /Nursery, section A: enter the number of students \(a whole number from 1 to 200\)\./,
  );
  for (const bad of ['0', '201', '4.5', '-3']) {
    const n = doc.querySelector('[data-n="0,-1,0"]');
    n.value = bad;
    n.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
    assert.match(err(), /enter the number of students/, bad);
  }
  const n = doc.querySelector('[data-n="0,-1,0"]');
  n.value = '35';
  n.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
  click(doc.querySelector('#next'));
  assert.equal(doc.querySelector('#p2').hidden, false);
});

test('selected subjects show as a few chips and "+N more"', () => {
  const { doc } = classPage('en');
  tick(doc, '[data-c="0"]');
  click(doc.querySelector('[data-dd="0,-1"]'));
  tick(doc, '[data-sall="0,-1"]');
  const total = doc.querySelectorAll('.pn [data-sb]').length; // the panel lists every subject
  assert.ok(total > 8);
  const chips = () => doc.querySelectorAll('.subs .chip').length;
  assert.equal(chips(), 4);
  const more = doc.querySelector('[data-more]');
  assert.equal(more.textContent, `+${total - 4} more`);
  click(more);
  assert.equal(chips(), total);
  assert.equal(doc.querySelector('[data-more]').textContent, 'Show less');
});

test('every text of the class page is in the staff dictionary: Hindi and Marathi differ from English', () => {
  for (const lang of ['hi', 'mr']) {
    const { doc, seen } = classPage(lang);
    // static texts are already translated
    assert.notEqual(doc.querySelector('h1').textContent, 'Class & Section Setup');
    tick(doc, '[data-c="0"]');
    tick(doc, '[data-s="0,-1,1"]');
    click(doc.querySelector('[data-dd="0,-1"]'));
    tick(doc, '[data-sall="0,-1"]');
    click(doc.querySelector('[data-more]'));
    const add = doc.querySelector('[data-a="0,-1"]');
    add.value = 'a';
    add.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true }));
    click(doc.querySelector('#next'));
    // Class 11: streams, a repeated stream name, an empty Others name
    tick(doc, '[data-c="13"]');
    tick(doc, '[data-c="14"]');
    click(doc.querySelector('[data-sadd="14"]'));
    click(doc.querySelector('#next'));
    click(doc.querySelector('[data-sv="14,0"]'));
    tick(doc, '[data-son="14,0"]');
    click(doc.querySelector('#next'));
    const same = [...seen].filter((s) => {
      const t = doc.defaultView.parent.I18N.translate(s);
      return t === s && !/^[+\d ·]*$|^e\.g\./.test(s);
    });
    assert.deepEqual(
      same.filter((s) => /[a-z]{4}/.test(s) && !/^(Class|Nursery)/.test(s)),
      [],
      lang,
    );
  }
});

// Staff timings: the school timing is the default; a timing set apart keeps its own value.
function timings() {
  const names = ['sdDraft', 'sdSeed', 'tpSet'];
  const code = names.map((n) => new RegExp(`function ${n}\\(.*`).exec(design)[0]).join('\n');
  const ctx = vm.createContext({ S: { seg: {} }, SETUP: { tim: [], stf: [] } });
  vm.runInContext(code, ctx);
  return ctx;
}

test('staff timings follow the school timing until they are changed', () => {
  const ctx = timings();
  ctx.SETUP.tim = [{ id: 't1', n: 'Regular', from: '08:00', to: '14:00' }];
  vm.runInContext(`sdSeed()`, ctx);
  const draft = () => JSON.parse(JSON.stringify(vm.runInContext('S.seg.sd', ctx)));
  assert.deepEqual(
    draft().stf.map((z) => [z.who, z.from, z.to]),
    [
      ['Teaching staff', '08:00', '14:00'],
      ['Non-teaching staff', '08:00', '14:00'],
    ],
  );
  vm.runInContext(`tpSet('tmF0','07:45');tpSet('tmT0','11:30')`, ctx);
  assert.deepEqual(
    draft().stf.map((z) => [z.from, z.to]),
    [
      ['07:45', '11:30'],
      ['07:45', '11:30'],
    ],
  );
  vm.runInContext(`tpSet('ssT1','13:00');tpSet('tmT0','12:00')`, ctx);
  assert.deepEqual(
    draft().stf.map((z) => [z.from, z.to]),
    [
      ['07:45', '12:00'],
      ['07:45', '13:00'],
    ],
  );
});

test('no Hinglish is left in the staff web (design, bridge, patches, embedded pages)', () => {
  const hinglish =
    /\b(karo|likho|chuno|chunein|daalo|dalo|bharo|nahi|nahin|abhi|pehle|sabhi|khaali|theek|galat|dikhenge|doosra|cheez|cheezein|poora|kripya|karni|hata dein|hai\.|zyada|ho gaya|ho sakta|se hai|mein)\b/i;
  const files = {
    design,
    bridge: read('../src/bridge.js'),
    patches: read('../src/patches.mjs'),
    timetable: read('../src/school-timetable.html'),
    CLSSRC: embedded('CLSSRC'),
    TTSRC: embedded('TTSRC'),
  };
  for (const [name, text] of Object.entries(files)) {
    // the design's sample data has a few Hindi names (Pushp ki Abhilasha), never a UI sentence
    const hits = text.split('\n').filter((l) => hinglish.test(l) && !/Abhilasha/.test(l));
    assert.deepEqual(
      hits.map((l) => l.slice(0, 120)),
      [],
      name,
    );
  }
});
