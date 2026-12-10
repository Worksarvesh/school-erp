// API text reaches the page HTML-escaped (bridge.js htmlSafe: & < > " '). Checked in a real DOM
// (jsdom) with the real code: bridge.js's own escape, and the design's esc() as patched by the
// build, for both kinds of place the design writes text: straight into HTML (also inside
// single-quoted attributes), and through esc().
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { JS_PATCHES } from '../src/patches.mjs';

const EVIL = '<img src=x onerror=alert(1)>';
const QUOTE_EVIL = "x' onmouseover='alert(1)";
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const bridge = read('../src/bridge.js');
const escChar = new Function(
  `${bridge.match(/function escChar\(c\) \{[\s\S]*?\n {2}\}/)[0]}; return escChar;`,
)();
const escRe = eval(bridge.match(/function htmlSafe[\s\S]*?v\.replace\((\/[^/]+\/g), escChar\)/)[1]);
const fromApi = (v) => v.replace(escRe, escChar); // what htmlSafe does to every API string

const patch = JS_PATCHES.find((p) => p.name.startsWith('esc():'));
const design = read('../../../design/school-app-v2.html');
const designEsc = design.match(/function esc\(s\)\{[^\n]*?\}\)\}/)[0];
const esc = new Function(`${designEsc.replace(patch.find, patch.replace)}; return esc;`)();

function render(html) {
  const dom = new JSDOM('<!DOCTYPE html><div id="app"></div>');
  dom.window.document.getElementById('app').innerHTML = html;
  return dom.window.document.getElementById('app');
}

test('the patch really changes the design esc()', () => {
  assert.ok(designEsc.includes(patch.find));
});

test('bridge.js escapes all five characters', () => {
  assert.equal(fromApi(`&<>"'`), '&#38;&lt;&gt;&quot;&#39;');
});

test('an API name written straight into HTML shows as text, never as an element', () => {
  const app = render(
    `<h3>${fromApi(EVIL)}</h3><button aria-label="Open ${fromApi(`"${EVIL}`)} timetable"></button>`,
  );
  assert.equal(app.querySelector('img'), null);
  assert.equal(app.querySelector('h3').textContent, EVIL);
  assert.equal(app.querySelector('button').getAttribute('aria-label'), `Open "${EVIL} timetable`);
  assert.equal(app.querySelector('button').attributes.length, 1);
});

test('a single quote cannot break out of a single-quoted attribute', () => {
  const app = render(`<button title='${fromApi(QUOTE_EVIL)}'></button>`);
  const button = app.querySelector('button');
  assert.equal(button.attributes.length, 1);
  assert.equal(button.getAttribute('title'), QUOTE_EVIL);
});

test('through the patched esc(), API text shows exactly as typed and is never markup', () => {
  const app = render(
    `<h3>${esc(fromApi(EVIL))}</h3><p>${esc(fromApi("D'Souza & Sons"))}</p>` +
      `<i title='${esc(fromApi(QUOTE_EVIL))}'></i>`,
  );
  assert.equal(app.querySelector('img'), null);
  assert.equal(app.querySelector('h3').textContent, fromApi(EVIL)); // shown as entities, harmless
  assert.equal(app.querySelector('p').textContent, "D'Souza & Sons");
  assert.equal(app.querySelector('i').attributes.length, 1);
});

test('esc() still escapes a plain "&", so the embedded pages it carries are unchanged', () => {
  assert.equal(esc('a &amp; b & c'), 'a &amp;amp; b &amp; c');
  assert.equal(esc('&#38;&#39;'), '&#38;&#39;');
});
