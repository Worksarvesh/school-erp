// Builds the staff web app from the approved prototype in `school prototype/`.
// The prototype files are only read, never changed. Each role page is copied as it is, plus:
//   - shared/bridge.js (API client, sign-in, data loading, writes), loaded before the role script;
//   - the patches in src/patches.mjs, applied to the role script. Every patch must match exactly
//     the number of times it expects, or the build stops, so a prototype update can't silently
//     break the wiring.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JS_PATCHES } from '../src/patches.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const proto = resolve(app, '../../school prototype');
const out = join(app, 'dist');
const ROLES = ['principal', 'vice-principal', 'admin', 'teaching-staff', 'non-teaching-staff'];

const md5 = (s) => createHash('md5').update(s).digest('hex');
const count = (hay, needle) => hay.split(needle).length - 1;

function applyPatches(src, file) {
  let js = src;
  for (const p of JS_PATCHES) {
    const n = count(js, p.find);
    const want = p.count ?? 1;
    if (n !== want) {
      throw new Error(`${file}: patch "${p.name}" expects ${want} match(es), found ${n}`);
    }
    js = js.split(p.find).join(p.replace);
  }
  return js;
}

// Empty dist/ but keep the folder: on Windows a folder that a shell or the server has open can't be removed.
if (existsSync(out)) for (const f of readdirSync(out)) rmSync(join(out, f), { recursive: true, force: true, maxRetries: 3 });
mkdirSync(join(out, 'shared'), { recursive: true });
cpSync(join(app, 'src/bridge.js'), join(out, 'shared/bridge.js'));

const seen = { css: new Set(), js: new Set() };
for (const role of ROLES) {
  const dir = join(proto, role);
  const html = readFileSync(join(dir, `${role}.html`), 'utf8');
  const css = readFileSync(join(dir, `${role}.css`), 'utf8');
  const js = readFileSync(join(dir, `${role}.js`), 'utf8');
  seen.css.add(md5(css));
  seen.js.add(md5(js));

  const tag = `<script src="${role}.js"></script>`;
  if (count(html, tag) !== 1) throw new Error(`${role}.html: role script tag not found`);
  const page = html.replace(tag, `<script src="../shared/bridge.js"></script>\n${tag}`);

  mkdirSync(join(out, role), { recursive: true });
  writeFileSync(join(out, role, `${role}.html`), page);
  writeFileSync(join(out, role, `${role}.css`), css);
  writeFileSync(join(out, role, `${role}.js`), applyPatches(js, `${role}.js`));
}

if (seen.css.size > 1 || seen.js.size > 1) {
  console.warn(
    'Note: the role copies of the prototype CSS/JS are no longer identical; each was patched on its own.',
  );
}
console.log(`Built ${ROLES.length} role pages from the prototype into ${out} (${JS_PATCHES.length} patches).`);
