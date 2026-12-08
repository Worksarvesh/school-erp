// Fails when hi or mr miss a key of en, when {{placeholders}} differ, or when a language's index.ts
// leaves out one of its JSON files. Lists (does not fail on) extra and unused keys.
// Run: pnpm --filter @school-erp/i18n run check-keys
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, LOCALES, REPO, loadCatalog, placeholders } from './catalog.ts';

const catalog = loadCatalog();
const en = catalog.en!;
const errors: string[] = [];
const notes: string[] = [];

for (const lang of LANGS) {
  const index = fs.readFileSync(path.join(LOCALES, lang, 'index.ts'), 'utf8');
  for (const f of fs.readdirSync(path.join(LOCALES, lang)).filter((f) => f.endsWith('.json'))) {
    if (!index.includes(`'./${f}'`)) errors.push(`${lang}/index.ts does not import ${f}`);
  }
  if (lang === 'en') continue;
  const other = catalog[lang]!;
  for (const [key, text] of en) {
    const t = other.get(key);
    if (t === undefined) errors.push(`${lang}: missing ${key}`);
    else if (!t.trim()) errors.push(`${lang}: empty ${key}`);
    else if (placeholders(t) !== placeholders(text))
      errors.push(
        `${lang}: placeholders differ in ${key} (en: ${placeholders(text) || '-'}, ${lang}: ${placeholders(t) || '-'})`,
      );
  }
  for (const key of other.keys()) if (!en.has(key)) notes.push(`${lang}: extra key ${key}`);
}

// Used = written as 'ns:key' in app code (plural base too), or its English text is shown by the
// staff web app's DOM translator. errors and validation are looked up by API code at runtime.
function read(dir: string, ext: RegExp): string {
  if (!fs.existsSync(dir)) return '';
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && ext.test(e.name) && !e.parentPath.includes('node_modules'))
    .map((e) => fs.readFileSync(path.join(e.parentPath, e.name), 'utf8'))
    .join('\n');
}
const code = ['apps/student-app/app', 'apps/student-app/src', 'packages/ui/src']
  .map((d) => read(path.join(REPO, d), /\.tsx?$/))
  .join('\n');
const staff = [
  read(path.join(REPO, 'design'), /\.html$/),
  read(path.join(REPO, 'apps/staff-web/src'), /\.(js|html)$/),
].join('\n');
for (const [key, text] of en) {
  const ns = key.split(':')[0];
  if (ns === 'errors' || ns === 'validation') continue;
  // Code writes t('key') inside useTranslation('ns'), or t('ns:key') for another namespace. A
  // dynamic t(`status.${s}`) can't be seen, so this is a list to read, not a failure.
  const keyPath = key.slice(ns!.length + 1).replace(/_(zero|one|two|few|many|other)$/, '');
  const used = [`'${keyPath}'`, `'${ns}:${keyPath}'`].some((k) => code.includes(k));
  if (!used && !staff.includes(text)) notes.push(`unused? ${key}`);
}

notes.forEach((n) => console.log(`note  ${n}`));
errors.forEach((e) => console.error(`ERROR ${e}`));
console.log(
  `${en.size} keys in en; ${LANGS.map((l) => `${l}=${catalog[l]!.size}`).join(' ')}; ${errors.length} errors`,
);
process.exit(errors.length ? 1 : 0);
