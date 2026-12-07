import fs from 'node:fs';
import path from 'node:path';

export const LANGS = ['en', 'hi', 'mr'] as const;
export const LOCALES = path.join(import.meta.dirname, '..', 'src', 'locales');
export const REPO = path.join(import.meta.dirname, '..', '..', '..');

type Tree = { [k: string]: string | Tree };

function flatten(tree: Tree, prefix: string, out: Map<string, string>) {
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out.set(key, v);
    else flatten(v, key, out);
  }
}

/** lang -> "namespace:dotted.key" -> text */
export function loadCatalog(): Record<string, Map<string, string>> {
  const result: Record<string, Map<string, string>> = {};
  for (const lang of LANGS) {
    const map = new Map<string, string>();
    for (const file of fs
      .readdirSync(path.join(LOCALES, lang))
      .filter((f) => f.endsWith('.json'))) {
      const ns = file.replace(/\.json$/, '');
      const flat = new Map<string, string>();
      flatten(JSON.parse(fs.readFileSync(path.join(LOCALES, lang, file), 'utf8')), '', flat);
      for (const [k, v] of flat) map.set(`${ns}:${k}`, v);
    }
    result[lang] = map;
  }
  return result;
}

export const placeholders = (text: string) =>
  [...text.matchAll(/\{\{\s*([\w.]+)[^}]*\}\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',');
