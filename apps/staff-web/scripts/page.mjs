// The staff web page: the approved design with the patches applied and the bridge loaded first.
// Used by scripts/build.mjs and by the tests, so they check the page the build would write.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JS_PATCHES } from '../src/patches.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const design = resolve(here, '../../../design/school-app-v2.html');

const count = (hay, needle) => hay.split(needle).length - 1;

function applyPatches(src) {
  let page = src;
  for (const p of JS_PATCHES) {
    const n = count(page, p.find);
    const want = p.count ?? 1;
    if (n !== want) {
      throw new Error(
        `school-app-v2.html: patch "${p.name}" expects ${want} match(es), found ${n}`,
      );
    }
    page = page.split(p.find).join(p.replace);
  }
  return page;
}

export function buildPage() {
  const original = readFileSync(design, 'utf8');
  // The design file uses CRLF line endings; the patches are written with LF. Line endings don't
  // change how the page renders or runs.
  const source = original.replace(/\r\n/g, '\n');
  const firstScript = '<body>\n<div class="app" id="app"></div>\n\n<script>';
  if (count(source, firstScript) !== 1) throw new Error('school-app-v2.html: page body not found');
  const page = applyPatches(source).replace(
    firstScript,
    '<body>\n<div class="app" id="app"></div>\n\n<script src="i18n.js"></script>\n<script src="bridge.js"></script>\n<script>',
  );
  return { original, page };
}
