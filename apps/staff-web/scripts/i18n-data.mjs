// [English, translation] pairs of the staff namespace (packages/i18n), for src/i18n.js. Used by the
// build (inlined as window.I18N_DATA) and by the tests.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const locales = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../packages/i18n/src/locales',
);

const flat = (o, prefix = '', out = new Map()) => {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string') out.set(prefix + k, v);
    else flat(v, `${prefix}${k}.`, out);
  }
  return out;
};
const staffText = (lang) =>
  flat(JSON.parse(readFileSync(join(locales, lang, 'staff.json'), 'utf8')));
const languages = (lang) => JSON.parse(readFileSync(join(locales, lang, 'languages.json'), 'utf8'));

/**
 * Medium (language) names, [English, translation], "Semi-English" first. src/i18n.js applies them
 * only inside [data-i18n-medium], so a subject the school named "Hindi" stays as named.
 */
function mediumNames(lang) {
  const en = languages('en');
  const tr = languages(lang);
  return [
    [en.semiEnglish, tr.semiEnglish],
    ...Object.entries(en.names).map(([code, name]) => {
      if (!tr.names[code]) throw new Error(`languages.json: ${lang} has no "${code}"`);
      return [name, tr.names[code]];
    }),
  ];
}

export function i18nData() {
  const en = staffText('en');
  const pairs = Object.fromEntries(
    ['hi', 'mr'].map((lang) => {
      const tr = staffText(lang);
      return [
        lang,
        [...en].map(([key, text]) => {
          if (!tr.has(key)) throw new Error(`staff.json: ${lang} has no "${key}"`);
          return [text, tr.get(key)];
        }),
      ];
    }),
  );
  return { ...pairs, mediums: { hi: mediumNames('hi'), mr: mediumNames('mr') } };
}
