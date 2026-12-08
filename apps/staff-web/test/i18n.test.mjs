// src/i18n.js in a real DOM (jsdom), with the staff texts the build inlines: exact strings,
// "{{value}}" patterns, dates, data left alone, and English restored byte for byte.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { i18nData } from '../scripts/i18n-data.mjs';

const source = readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
const data = i18nData();

function page(html, lang = 'en') {
  const dom = new JSDOM(`<!DOCTYPE html><body><div id="app">${html}</div></body>`, {
    runScripts: 'outside-only',
    url: 'http://localhost/',
  });
  const { window } = dom;
  window.localStorage.setItem('app.language', lang);
  window.I18N_DATA = data;
  window.eval(source);
  return window;
}
// The observer runs after the current task.
const settle = () => new Promise((r) => setTimeout(r, 0));

test('an exact UI string is translated', () => {
  const w = page('');
  w.I18N.set('hi');
  assert.equal(w.I18N.translate('Welcome'), 'स्वागत है');
});

test('a placeholder pattern keeps its value', () => {
  const w = page('');
  w.I18N.set('hi');
  assert.equal(w.I18N.translate('Resend OTP in 0:30'), '0:30 में OTP दोबारा भेजें');
  assert.equal(w.I18N.translate('7:45 am to 3:45 pm'), '7:45 am से 3:45 pm');
});

test('a date made of month and weekday names is translated', () => {
  const w = page('');
  w.I18N.set('hi');
  assert.equal(w.I18N.translate('Thursday, 26 November'), 'गुरुवार, 26 नवंबर');
});

test('a text made of parts: UI parts are translated, data parts stay', () => {
  const w = page('');
  w.I18N.set('hi');
  assert.equal(w.I18N.translate('Roll 3 · Attendance'), 'रोल 3 · उपस्थिति');
  assert.equal(w.I18N.translate('Asha Rao, Present'), 'Asha Rao, उपस्थित');
  assert.equal(w.I18N.translate('Asha Rao · Mathematics'), 'Asha Rao · Mathematics');
});

test('anything else (names, data) is left as it is', () => {
  const w = page('');
  w.I18N.set('hi');
  assert.equal(w.I18N.translate('Asha Rao'), 'Asha Rao');
  assert.equal(w.I18N.translate('Welcome back to Sunrise'), 'Welcome back to Sunrise');
});

test('en -> hi -> en restores the page byte for byte; data containers never change', async () => {
  const html =
    '<h1> Welcome </h1><p class="x">Get Started</p>' +
    '<input placeholder="Resend OTP in 0:30" title="Welcome">' +
    '<span>Thursday, 26 November</span><b>Asha Rao</b>' +
    '<div class="nm">Welcome</div><div data-i18n-skip="">Get Started</div>';
  const w = page(html);
  const app = w.document.getElementById('app');
  const english = app.innerHTML;

  w.I18N.set('hi');
  assert.match(app.innerHTML, /<h1> स्वागत है <\/h1>/);
  assert.match(app.innerHTML, /placeholder="0:30 में OTP दोबारा भेजें"/);
  assert.match(app.innerHTML, /गुरुवार, 26 नवंबर/);
  assert.equal(app.querySelector('.nm').textContent, 'Welcome');
  assert.equal(app.querySelector('[data-i18n-skip]').textContent, 'Get Started');
  assert.equal(w.document.documentElement.lang, 'hi');

  // The design re-renders part of the page while in Hindi: new nodes are translated too.
  app.querySelector('.x').textContent = 'Welcome';
  await settle();
  assert.equal(app.querySelector('.x').textContent, 'स्वागत है');
  app.querySelector('.x').textContent = 'Get Started';
  await settle();

  w.I18N.set('en');
  await settle();
  // The picker is added on sign-in screens only; everything else is the English HTML exactly.
  app.querySelector('#i18n-picker')?.remove();
  assert.equal(app.innerHTML, english);
});

test('the Devanagari font rules are on only in Hindi and Marathi', () => {
  const w = page('');
  const sheet = w.document.getElementById('i18n-fonts').sheet;
  assert.equal(sheet.disabled, true);
  w.I18N.set('mr');
  assert.equal(sheet.disabled, false);
  w.I18N.set('en');
  assert.equal(sheet.disabled, true);
});

// Medium (language) names are a fixed list: translated wherever the design marks a medium name
// ([data-i18n-medium]), for every language of the shared list. Subject names are school data and
// stay as named, even "Hindi".
const enLanguages = JSON.parse(
  readFileSync(new URL('../../../packages/i18n/src/locales/en/languages.json', import.meta.url)),
);
const NAMES = Object.values(enLanguages.names);

for (const lang of ['hi', 'mr']) {
  test(`${lang}: no medium name shows in English; subject names stay as named`, async () => {
    const medium = (t) => `<p data-i18n-medium>${t}</p>`;
    const html =
      NAMES.map(
        (n) =>
          medium(n) +
          medium(`Semi-English ${n}`) +
          medium(`${n} medium · 5 chapters`) +
          medium(`Class 8 · Semi-English ${n}`),
      ).join('') +
      medium('Semi-English Marathi, English') +
      `<select data-i18n-medium><option>Choose a language</option>${NAMES.map((n) => `<option>${n}</option>`).join('')}</select>` +
      '<button data-i18n-medium aria-label="Remove Semi-English Marathi">x</button>' +
      '<h3 id="subject">Hindi</h3><h3 id="subject2">Marathi</h3><p id="mixed">Mathematics · Hindi</p>';
    const w = page(html, lang);
    await settle();
    const app = w.document.getElementById('app');
    const english = new RegExp(`\b(${NAMES.join('|')}|Semi-English)\b`);
    for (const el of app.querySelectorAll('[data-i18n-medium]')) {
      assert.doesNotMatch(el.textContent, english, el.outerHTML);
      const label = el.getAttribute('aria-label');
      if (label) assert.doesNotMatch(label, english, label);
    }
    assert.equal(app.querySelector('#subject').textContent, 'Hindi');
    assert.equal(app.querySelector('#subject2').textContent, 'Marathi');
    assert.equal(app.querySelector('#mixed').textContent, 'Mathematics · Hindi');
    assert.equal(app.querySelector('[data-i18n-medium]').textContent, 'मराठी');
  });
}
