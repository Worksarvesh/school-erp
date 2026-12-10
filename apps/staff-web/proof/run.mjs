// Side-by-side proof: design/school-app-v2.html against the staff web app, every screen, every role.
//
//   node proof/run.mjs off    API switched off (dist-proof on :5181): both themes, target zero
//                             pixel differences. Compares the full DOM and the pixels of every
//                             scrolled segment of every screen.
//   node proof/run.mjs live   The app on the real API (:5180) against the design: same screens,
//                             structure check (element tree and classes) and the text that differs.
//
// Both pages get the same frozen clock and random numbers, and CSS animations are switched off in
// both, so only real differences show. Output: proof/out/<mode>/ (screenshots, report.json, report.html).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, profileDir, sleep } from './cdp.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2] === 'live' ? 'live' : 'off';
const ONLY = process.argv[3]; // optional: one role, e.g. admin
const W = 412,
  H = 915;
const OUT = join(here, 'out', mode);
const DESIGN_URL = 'http://localhost:5181/original.html';
// PROOF_APP_URL: the live app elsewhere, when :5180 is already taken by another server.
const APP_URL =
  mode === 'off'
    ? 'http://localhost:5181/index.html'
    : (process.env.PROOF_APP_URL ?? 'http://localhost:5180/index.html');
const THEMES = mode === 'off' ? ['dark', 'light'] : ['dark'];
const ROLES = ['principal', 'vp', 'admin', 'teacher', 'staff'];

// ---------- the screen list, from the design file itself ----------
const html = readFileSync(resolve(here, '../../../design/school-app-v2.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const keysOf = (js) => [
  ...new Set([...js.matchAll(/V\[(?:'|")([^'"]+)(?:'|")\]\s*=/g)].map((m) => m[1])),
];
const V1 = keysOf(scripts[0]); // Admin, Teaching staff, Non-teaching staff
const V2 = keysOf(scripts[1]); // Principal, Vice Principal
const AUTH = [
  'welcome',
  'role',
  'p-phone',
  'p-otp',
  'p-details',
  'p-location',
  'p-school',
  'p-add-school',
  'pending',
  'verified',
  'add-admin',
  'add-vp',
  ...['vp', 'admin', 'teacher', 'staff'].flatMap((r) => [`login/${r}`, `forgot/${r}`]),
];

function screensFor(role, tabs) {
  const list = role === 'principal' || role === 'vp' ? V2 : V1;
  const tabKeys = new Set(tabs.map((t) => `${role}.${t}`));
  const prefixed = /^(principal|vp|admin|teacher|staff)\./;
  return list.filter((k) => !tabKeys.has(k) && (!prefixed.test(k) || k.startsWith(role + '.')));
}

// ---------- same clock and random numbers in both pages; no animations ----------
const INIT = `(() => {
  const T = new Date('2026-12-02T10:45:00+05:30').getTime(), D = Date;
  function F(...a) { if (!new.target) return new D(T).toString(); return a.length ? new D(...a) : new D(T); }
  F.prototype = D.prototype; F.now = () => T; F.UTC = D.UTC; F.parse = D.parse; window.Date = F;
  let s = 20261202; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
})();`;
const STILL = `(() => { if (document.getElementById('__still')) return; const st = document.createElement('style'); st.id = '__still';
  st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';
  document.head.appendChild(st); })()`;

// ---------- in-page helpers ----------
const SNAP = `(() => {
  const app = document.getElementById('app'), root = document.documentElement;
  const sig = (el) => { const kids = []; for (const c of el.children) { const k = sig(c); if (kids[kids.length - 1] !== k) kids.push(k); }
    return el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].sort().join('.') : '') + (kids.length ? '[' + kids.join(',') + ']' : ''); };
  const main = document.getElementById('main');
  return { dom: root.getAttribute('data-theme') + '|' + (root.getAttribute('style') || '') + '|' + app.outerHTML, sig: sig(app),
    text: app.innerText.split('\\n').map((t) => t.trim()).filter(Boolean),
    scroll: main ? Math.max(0, main.scrollHeight - main.clientHeight) : 0 };
})()`;
// Screens that show one item get the first item of the design's own sample data (same in both pages).
const OPEN = (s) => `(() => { const q = ${JSON.stringify(s)};
  const g = (f) => { try { return f(); } catch (_) { return undefined; } };
  const first = { appr: () => APPROVALS[0].id, apst: () => 'stu:0', rep: () => Object.keys(REP)[0], grp: () => Object.keys(GROUPS)[0],
    task: () => TASKS[0].id, asset: () => ASSETS[0].id, smchat: () => Object.keys(SMSG)[0], cgchat: () => CGR[0].id,
    addacct: () => 'admin' };
  const arg = first[q] ? g(first[q]) : undefined;
  const tries = arg !== undefined ? [':' + arg] : ['', ':0'];
  for (const t of tries) { S.tab = 'home'; S.stack = [q + t]; S.seg = {}; try { render(); return q + t; } catch (e) { if (t === tries[tries.length - 1]) throw e; } } })()`;
const scrollTo = (y) =>
  `(() => { const m = document.getElementById('main'); if (m) m.scrollTop = ${y}; return m ? m.scrollTop : 0; })()`;
// Wait until the page is still: fonts loaded, embedded sub-apps (iframes) loaded, and no height changing.
const SETTLE = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await document.fonts.ready;
  const frames = [...document.querySelectorAll('iframe')];
  for (const f of frames) {
    for (let i = 0; i < 60; i++) { const d = f.contentDocument; if (d && d.readyState === 'complete') break; await wait(100); }
    const d = f.contentDocument;
    if (d) { try { await d.fonts.ready; } catch (_) {}
      if (d.head && !d.getElementById('__still')) { const st = d.createElement('style'); st.id = '__still';
        st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'; d.head.appendChild(st); } }
  }
  let last = '', same = 0;
  for (let i = 0; i < 50 && same < 3; i++) {
    const m = document.getElementById('main');
    const k = (m ? m.scrollHeight : 0) + '|' + frames.map((f) => f.offsetHeight + ':' + (f.contentDocument && f.contentDocument.body ? f.contentDocument.body.scrollHeight : 0)).join(',');
    if (k === last) same++; else { same = 0; last = k; }
    await wait(100);
  }
  return true;
})()`;
const settle = async (b) => {
  await b.eval(STILL);
  await b.eval(SETTLE);
  await sleep(100);
};

// Pixel diff in a browser canvas: count of differing pixels and a diff image.
const DIFF = (a, b) => `(async () => {
  const load = (d) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + d; });
  const [A, B] = await Promise.all([load(${JSON.stringify(a)}), load(${JSON.stringify(b)})]);
  const w = Math.max(A.width, B.width), h = Math.max(A.height, B.height);
  const px = (img) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h); };
  const pa = px(A), pb = px(B), out = new ImageData(w, h); let n = 0;
  for (let i = 0; i < pa.data.length; i += 4) {
    const same = pa.data[i] === pb.data[i] && pa.data[i + 1] === pb.data[i + 1] && pa.data[i + 2] === pb.data[i + 2] && pa.data[i + 3] === pb.data[i + 3];
    if (!same) n++;
    out.data[i] = same ? pa.data[i] * 0.25 : 255; out.data[i + 1] = same ? pa.data[i + 1] * 0.25 : 0; out.data[i + 2] = same ? pa.data[i + 2] * 0.25 : 60; out.data[i + 3] = 255;
  }
  if (!n) return { n: 0 };
  const c = new OffscreenCanvas(w, h); c.getContext('2d').putImageData(out, 0, 0);
  const blob = await c.convertToBlob({ type: 'image/png' });
  const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { n, img: btoa(s) };
})()`;

// ---------- sign-in for the live app ----------
const env = readFileSync(resolve(here, '../../../.env'), 'utf8');
const PW = (env.match(/^SEED_DEMO_PASSWORD=(.*)$/m) || [])[1]?.trim();
const OTP = (env.match(/^OTP_FIXED_CODE=(.*)$/m) || [])[1]?.trim() || '999999';
const USERS = {
  vp: 'SCH0001VP0001',
  admin: 'SCH0001A0001',
  teacher: 'SCH0001TS0001',
  staff: 'SCH0001NTS0001',
};
async function signInLive(b, role, theme) {
  await b.go(APP_URL);
  await b.eval(
    `sessionStorage.clear(); localStorage.clear(); localStorage.setItem('vps-theme', '${theme}'); true`,
  );
  const fill = (sel, v) =>
    b.eval(
      `(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`,
    );
  const next = () => b.eval(`document.querySelector('[data-aact="next"]').click(), true`);
  if (role === 'principal') {
    await b.go(`${APP_URL}?s=${Date.now()}#p-phone`);
    await sleep(800);
    await fill('#f-phone', '9000010101');
    await next();
    await sleep(2500);
    await b.eval(
      `(() => { const i = [...document.querySelectorAll('input')]; ${JSON.stringify(OTP)}.split('').forEach((c, k) => { i[k].value = c; i[k].dispatchEvent(new Event('input', { bubbles: true })) }); return true })()`,
    );
    await sleep(300);
    await b.eval(`(document.querySelector('[data-aact="next"]') || { click() {} }).click(), true`);
  } else {
    await b.go(`${APP_URL}?s=${Date.now()}#login/${role}`);
    await sleep(800);
    await fill('#f-user', USERS[role]);
    await fill('#f-pw', PW);
    await next();
  }
  for (let i = 0; i < 60; i++) {
    if (
      await b.eval(
        `!!(window.S && S.role === '${role}' && document.getElementById('app').style.visibility !== 'hidden')`,
      )
    )
      return;
    await sleep(250);
  }
  throw new Error(
    `live sign-in as ${role} did not finish: ${(await b.eval('document.body.innerText')).slice(0, 300)}`,
  );
}

// ---------- run ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const opts = (name, port) => ({
  profile: profileDir(join(here, 'out'), `${mode}-${name}`),
  width: W,
  height: H,
  port,
  init: INIT,
});
const [design, appB, differ] = await Promise.all([
  launch(opts('design', 9401)),
  launch(opts('app', 9402)),
  launch(opts('diff', 9403)),
]);
await differ.eval('true');
const results = [];
let shotN = 0,
  loadN = 0;
const save = (name, b64) => {
  const f = `${String(++shotN).padStart(4, '0')}-${name}.png`;
  writeFileSync(join(OUT, f), Buffer.from(b64, 'base64'));
  return f;
};
const slug = (s) => s.replace(/[^a-z0-9.-]+/gi, '_');

async function capture(group, screen, nav) {
  const [da, aa] = [design, appB];
  let err = [null, null];
  await Promise.all(
    [da, aa].map(async (b, i) => {
      try {
        await b.eval(nav);
      } catch (e) {
        err[i] = String(e.message).split('\n')[0];
      }
    }),
  );
  await Promise.all([settle(da), settle(aa)]);
  const [sd, sa] = await Promise.all([da.eval(SNAP), aa.eval(SNAP)]);
  // CSP refusals in the app page (any frame) since the last screen.
  const csp = aa.csp.splice(0).map((t) => t.slice(0, 200));
  const rec = { group, screen, errors: err, segments: [], csp };
  if (mode === 'off') {
    rec.domEqual = sd.dom === sa.dom;
    if (!rec.domEqual) {
      let i = 0;
      while (sd.dom[i] === sa.dom[i]) i++;
      rec.domDiff = {
        design: sd.dom.slice(Math.max(0, i - 80), i + 120),
        app: sa.dom.slice(Math.max(0, i - 80), i + 120),
      };
    }
  } else {
    rec.structureEqual = sd.sig === sa.sig;
    const A = new Set(sd.text),
      B = new Set(sa.text);
    rec.onlyDesign = sd.text.filter((t) => !B.has(t)).slice(0, 25);
    rec.onlyApp = sa.text.filter((t) => !A.has(t)).slice(0, 25);
  }
  const maxScroll = Math.max(sd.scroll, sa.scroll);
  const steps = Math.min(8, 1 + Math.ceil(maxScroll / (H - 140)));
  for (let k = 0; k < steps; k++) {
    const y = Math.min(maxScroll, k * (H - 140));
    await Promise.all([da.eval(scrollTo(y)), aa.eval(scrollTo(y))]);
    await sleep(60);
    const [pd, pa] = await Promise.all([da.shot(), aa.shot()]);
    const d = await differ.eval(DIFF(pd, pa));
    const base = `${slug(group)}-${slug(screen)}-${k}`;
    rec.segments.push({
      y,
      diffPixels: d.n,
      design: save(base + '-design', pd),
      app: save(base + '-app', pa),
      diff: d.n ? save(base + '-diff', d.img) : null,
    });
  }
  rec.diffPixels = rec.segments.reduce((s, x) => s + x.diffPixels, 0);
  results.push(rec);
  const flag =
    mode === 'off'
      ? rec.diffPixels || !rec.domEqual
        ? 'DIFF'
        : 'same'
      : rec.structureEqual
        ? 'struct-same'
        : 'STRUCT-DIFF';
  console.log(
    `${group.padEnd(16)} ${screen.padEnd(26)} ${flag} ${rec.diffPixels}px${err[0] || err[1] ? ' ERR ' + JSON.stringify(err) : ''}${csp.length ? ' CSP ' + JSON.stringify(csp) : ''}`,
  );
}

const loadState = async (b, url, theme, nav, hash = '') => {
  await b.go(url);
  await b.eval(`sessionStorage.clear(); localStorage.clear(); localStorage.setItem('vps-theme', '${theme}');
    ${nav ? `sessionStorage.setItem('vps-nav', ${JSON.stringify(JSON.stringify(nav))});` : ''} true`);
  await b.go(`${url}?s=${++loadN}${hash}`);
};

for (const theme of THEMES) {
  // Sign-in screens (no one signed in), opened by their address as the design allows.
  if (mode === 'off' && !ONLY) {
    for (const scr of AUTH) {
      await Promise.all([
        loadState(design, DESIGN_URL, theme, null, '#' + scr),
        loadState(appB, APP_URL, theme, null, '#' + scr),
      ]);
      await capture(`sign-in/${theme}`, scr, 'true');
    }
  }
  for (const role of ROLES) {
    if (ONLY && ONLY !== role) continue;
    const group = `${role}/${theme}`;
    const nav = { role, tab: 'home', stack: [], seg: {} };
    await loadState(design, DESIGN_URL, theme, nav);
    if (mode === 'off') await loadState(appB, APP_URL, theme, nav);
    else await signInLive(appB, role, theme);
    await Promise.all([settle(design), settle(appB)]);
    const tabs = await design.eval(
      `[...document.querySelectorAll('nav [data-tab]')].map((b) => b.dataset.tab)`,
    );
    for (const t of tabs)
      await capture(group, `tab:${t}`, `S.tab = '${t}'; S.stack = []; S.seg = {}; render(); true`);
    // A screen that needs an item (a task, a chat) is opened with the first item the design accepts.
    for (const s of screensFor(role, tabs)) await capture(group, s, OPEN(s));
  }
}

await Promise.all([design.close(), appB.close(), differ.close()]);
await sleep(1500);
try {
  rmSync(join(here, 'out', '.profiles'), { recursive: true, force: true, maxRetries: 5 });
} catch {}

// ---------- report ----------
const bad = results.filter((r) =>
  mode === 'off' ? r.diffPixels || !r.domEqual : !r.structureEqual,
);
const summary = {
  mode,
  screens: results.length,
  segments: results.reduce((s, r) => s + r.segments.length, 0),
  differing: bad.length,
  pageErrors: { design: design.errors.length, app: appB.errors.length },
  cspViolations: results.reduce((n, r) => n + r.csp.length, 0),
  cspSample: [...new Set(results.flatMap((r) => r.csp))].slice(0, 10),
  errorsSample: { design: design.errors.slice(0, 10), app: appB.errors.slice(0, 10) },
};
writeFileSync(join(OUT, 'report.json'), JSON.stringify({ summary, results }, null, 1));
const esc = (s) =>
  String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const row = (
  r,
) => `<section class="${(mode === 'off' ? r.diffPixels || !r.domEqual : !r.structureEqual) ? 'bad' : 'ok'}"><h3>${esc(r.group)} · ${esc(r.screen)} — ${mode === 'off' ? `${r.diffPixels} px differ, DOM ${r.domEqual ? 'identical' : 'DIFFERENT'}` : `structure ${r.structureEqual ? 'same' : 'DIFFERENT'}`}</h3>
${mode === 'live' && (r.onlyDesign.length || r.onlyApp.length) ? `<p><b>Design only:</b> ${esc(r.onlyDesign.join(' · '))}<br><b>App only:</b> ${esc(r.onlyApp.join(' · '))}</p>` : ''}
${r.segments.map((g) => `<div class="seg"><figure><img loading="lazy" src="${g.design}"><figcaption>design</figcaption></figure><figure><img loading="lazy" src="${g.app}"><figcaption>app</figcaption></figure>${g.diff ? `<figure><img loading="lazy" src="${g.diff}"><figcaption>diff (${g.diffPixels}px)</figcaption></figure>` : ''}</div>`).join('')}</section>`;
writeFileSync(
  join(OUT, 'report.html'),
  `<!DOCTYPE html><meta charset="utf-8"><title>Proof (${mode})</title><style>body{font:14px system-ui;margin:16px}section{border-top:1px solid #ccc;padding:8px 0}.bad h3{color:#b3392f}.seg{display:flex;gap:8px}figure{margin:0}img{width:206px;border:1px solid #ddd}</style>
<h1>Proof, API ${mode === 'off' ? 'off' : 'live'}: ${summary.screens} screens, ${summary.differing} differ</h1><p>Differing screens first.</p>${[...bad, ...results.filter((r) => !bad.includes(r))].map(row).join('\n')}`,
);
console.log(JSON.stringify(summary, null, 1));
