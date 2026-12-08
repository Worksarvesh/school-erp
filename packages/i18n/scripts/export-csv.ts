// Writes TRANSLATION_REVIEW.csv (key, en, hi, mr, notes) for native-speaker review.
// Run: pnpm --filter @school-erp/i18n run export-csv
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog } from './catalog.ts';

const c = loadCatalog();
const cell = (s = '') => `"${s.replace(/"/g, '""')}"`;
const notesFile = path.join(import.meta.dirname, '..', 'translation-notes.json');
const notes: Record<string, string> = fs.existsSync(notesFile)
  ? JSON.parse(fs.readFileSync(notesFile, 'utf8'))
  : {};
const rows = [...c.en!.keys()].map((k) =>
  [k, c.en!.get(k), c.hi!.get(k), c.mr!.get(k), notes[k]].map(cell).join(','),
);
// BOM so Excel opens Devanagari as UTF-8.
fs.writeFileSync(
  path.join(import.meta.dirname, '..', 'TRANSLATION_REVIEW.csv'),
  '﻿' + ['key,en,hi,mr,notes', ...rows].join('\r\n') + '\r\n',
);
console.log(`${rows.length} rows written`);
