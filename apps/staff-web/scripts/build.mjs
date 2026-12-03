// Builds the staff web app from the approved design, design/school-app-v2.html (read only, never
// changed). The page is copied as it is, plus:
//   - bridge.js (API client, sign-in, data loading, writes), loaded before the design's scripts;
//   - the patches in src/patches.mjs, applied to the design's scripts. Every patch must match
//     exactly the number of times it expects, or the build stops, so a design update can't
//     silently break the wiring.
// Outputs:
//   dist/        the app (index.html + bridge.js), served by scripts/serve.mjs
//   dist-proof/  the same page with the API switched off (src/bridge-off.js), plus original.html
//                (the design file, byte for byte), for the side-by-side screenshot proof
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JS_PATCHES } from '../src/patches.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const design = resolve(app, '../../design/school-app-v2.html');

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

// Empty a folder but keep it: on Windows a folder that a shell or the server has open can't be removed.
function clean(dir) {
  if (existsSync(dir))
    for (const f of readdirSync(dir))
      rmSync(join(dir, f), { recursive: true, force: true, maxRetries: 3 });
  mkdirSync(dir, { recursive: true });
}

const original = readFileSync(design, 'utf8');
// The design file uses CRLF line endings; the patches are written with LF. Line endings don't
// change how the page renders or runs.
const source = original.replace(/\r\n/g, '\n');
const firstScript = '<body>\n<div class="app" id="app"></div>\n\n<script>';
if (count(source, firstScript) !== 1) throw new Error('school-app-v2.html: page body not found');
const page = applyPatches(source).replace(
  firstScript,
  '<body>\n<div class="app" id="app"></div>\n\n<script src="bridge.js"></script>\n<script>',
);

const out = join(app, 'dist');
clean(out);
writeFileSync(join(out, 'index.html'), page);
copyFileSync(join(app, 'src/bridge.js'), join(out, 'bridge.js'));

const proof = join(app, 'dist-proof');
clean(proof);
writeFileSync(join(proof, 'index.html'), page);
copyFileSync(join(app, 'src/bridge-off.js'), join(proof, 'bridge.js'));
writeFileSync(join(proof, 'original.html'), original);

console.log(
  `Built the staff web app from design/school-app-v2.html (${JS_PATCHES.length} patches): dist/ and dist-proof/.`,
);
