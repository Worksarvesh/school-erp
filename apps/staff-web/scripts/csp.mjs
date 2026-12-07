// Content-Security-Policy for the built staff web page (security hardening M5, 2026-12-08).
//
// Scripts run only from this origin or when their exact text is hashed here: the page's inline
// <script> blocks and every script of the embedded timetable and class pages (srcdoc frames inherit
// the page's policy), in each variant the page can produce. No 'unsafe-eval', and no 'unsafe-inline'
// for <script> elements. The design's inline event handlers (onchange="ttE(...)", built with
// per-element values, so they cannot be hashed) are allowed by script-src-attr; API text cannot add
// one, because bridge.js escapes both quote characters in it.
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const sha256 = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
const inlineScripts = (html) =>
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

function embedded(page, name) {
  const m = page.match(new RegExp(`\\b${name}='([A-Za-z0-9+/=]+)'`));
  if (!m) throw new Error(`csp: embedded page ${name} not found`);
  return Buffer.from(m[1], 'base64').toString('utf8');
}

/** BR.tpSrc, exactly as bridge.js builds it in the browser (Function.prototype.toString). */
function timePickerScript(bridgeSource) {
  const window = {};
  const document = { head: null, addEventListener() {}, getElementById: () => null };
  try {
    vm.runInNewContext(bridgeSource, { window, document, sessionStorage: { getItem: () => null } });
  } catch {
    // bridge.js goes on to wire a real page; BR.tpSrc is set before that.
  }
  if (typeof window.BR?.tpSrc !== 'string') throw new Error('csp: BR.tpSrc not found in bridge.js');
  return window.BR.tpSrc;
}

/** Every inline script text the page can run, mirroring ttSrc() and clsSrc() in the design. */
export function pageScripts(page, bridgeSource) {
  const scripts = inlineScripts(page);
  const plain = embedded(page, 'TTSRC'); // the API-off build and the teacher view
  scripts.push(...inlineScripts(plain));
  scripts.push(...inlineScripts(plain.replace('var ui={tab:"admin"', 'var ui={tab:"teacher"')));
  const admin = embedded(page, 'TTSRC_ADMIN')
    .split('family=Lexend:wght@300;400;500;600;700;800')
    .join('family=Public+Sans:wght@400;500;600;700')
    .split('Lexend')
    .join('Public Sans');
  for (const media of ['@media all', '@media not all']) {
    scripts.push(...inlineScripts(admin.split('@media (prefers-color-scheme:dark)').join(media)));
  }
  scripts.push(timePickerScript(bridgeSource));
  scripts.push(...inlineScripts(embedded(page, 'CLSSRC')));
  return [...new Set(scripts)];
}

export function contentSecurityPolicy(page, bridgeSource) {
  const hashes = [...new Set(pageScripts(page, bridgeSource).map(sha256))];
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`,
    "script-src-attr 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
