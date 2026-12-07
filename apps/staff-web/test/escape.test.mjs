// API text reaches the page HTML-escaped (bridge.js htmlSafe). Checked in a real DOM (jsdom) for
// both kinds of place the design writes text: straight into HTML, and through its own esc(),
// which runs unchanged (it also escapes whole embedded pages, so it must keep escaping "&").
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const EVIL = '<img src=x onerror=alert(1)>';
const design = readFileSync(new URL('../../../design/school-app-v2.html', import.meta.url), 'utf8');
const esc = new Function(`${design.match(/function esc\(s\)\{[^\n]*?\}\)\}/)[0]}; return esc;`)();
// What bridge.js does to every string of an API response.
const fromApi = (v) => v.replace(/[<>"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function render(html) {
  const dom = new JSDOM('<!DOCTYPE html><div id="app"></div>');
  dom.window.document.getElementById('app').innerHTML = html;
  return dom.window.document.getElementById('app');
}

test('an API name written straight into HTML shows as text, never as an element', () => {
  const app = render(
    `<h3>${fromApi(EVIL)}</h3><button aria-label="Open ${fromApi(`"${EVIL}`)} timetable"></button>`,
  );
  assert.equal(app.querySelector('img'), null);
  assert.equal(app.querySelector('h3').textContent, EVIL);
  assert.equal(app.querySelector('button').getAttribute('aria-label'), `Open "${EVIL} timetable`);
  assert.equal(app.querySelector('button').attributes.length, 1);
});

test('through the design esc(), an API name is still never an element', () => {
  const app = render(`<h3>${esc(fromApi(EVIL))}</h3><p>${esc('Asha Rao')}</p>`);
  assert.equal(app.querySelector('img'), null);
  assert.equal(app.querySelector('h3').textContent, fromApi(EVIL)); // shown as entities, harmless
  assert.equal(app.querySelector('p').textContent, 'Asha Rao');
});
