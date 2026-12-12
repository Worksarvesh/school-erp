/**
 * What the staff WebView may load. Pure functions (no React Native imports) so `node --test` can
 * check them; see navigation.test.mjs.
 *
 * Origins are compared as exact scheme + host + port, parsed here rather than with `URL` (React
 * Native's URL is incomplete). Anything unusual (user info, backslashes, odd characters) parses as
 * null, which never matches: unknown input is refused, not guessed.
 */

const DEFAULT_PORTS: Record<string, string> = { 'http:': '80', 'https:': '443' };
// scheme://authority, then the end or a path, query or fragment.
const HTTP_URL = /^(https?:)\/\/([^/?#]*)(?:[/?#]|$)/i;
// host (a name or IPv4) and an optional port. No user info, no IPv6, no backslash.
const AUTHORITY = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/i;

/** `https://host[:port]` with the default port dropped, lower case; null if not plain http(s). */
export function originOf(url: string): string | null {
  const m = HTTP_URL.exec(url);
  if (!m) return null;
  const scheme = m[1]!.toLowerCase();
  const a = AUTHORITY.exec(m[2]!);
  if (!a || a[1]!.startsWith('.') || a[1]!.endsWith('.')) return null;
  const host = a[1]!.toLowerCase();
  const n = a[2] === undefined ? '' : String(Number(a[2]));
  if (Number(n) > 65535) return null;
  const port = n && n !== DEFAULT_PORTS[scheme] ? `:${n}` : '';
  return `${scheme}//${host}${port}`;
}

/** True only for a URL on exactly this origin (scheme, host and port all equal). */
export function isSameOrigin(url: string, appOrigin: string): boolean {
  const origin = originOf(url);
  return origin !== null && origin === originOf(appOrigin);
}

export type NavigationDecision = 'load' | 'external' | 'block';

/**
 * - `load`: the staff web app itself, its own blob: downloads, and empty frames (about:blank,
 *   about:srcdoc), which have no origin and never receive the session.
 * - `external`: another http(s) site: opened in the phone's browser, never inside the app.
 * - `block`: everything else (data:, file:, javascript:, intent:, tel:, mailto:, sms:, ...).
 */
export function decideNavigation(url: string, appOrigin: string): NavigationDecision {
  if (isSameOrigin(url, appOrigin)) return 'load';
  if (url === 'about:blank' || url === 'about:srcdoc') return 'load';
  if (url.startsWith('blob:')) return isSameOrigin(url.slice(5), appOrigin) ? 'load' : 'block';
  return originOf(url) ? 'external' : 'block';
}

/**
 * Runs in the page before its own scripts: puts the saved session back into this tab, but only
 * when the page really is the staff web app (checked by the page's own location.origin, so a
 * look-alike host, an empty frame or a data: page never receives the refresh token).
 */
export function restoreSessionScript(saved: string | null, appOrigin: string, key: string): string {
  const origin = originOf(appOrigin);
  return `(function () {
  try { if (window.location.origin !== ${JSON.stringify(origin)}) return;
    var s = ${JSON.stringify(saved)};
    if (s && !sessionStorage.getItem(${JSON.stringify(key)})) sessionStorage.setItem(${JSON.stringify(key)}, s);
  } catch (e) {}
})(); true;`;
}

/**
 * WebView onHttpError: a 5xx for the staff app's own page (the host waking up, or down) shows the
 * app's "Try again" screen instead of the host's error page. Other errors and other origins stay.
 */
export function showsTryAgain(e: { statusCode: number; url: string }, appOrigin: string): boolean {
  return e.statusCode >= 500 && isSameOrigin(e.url, appOrigin);
}
