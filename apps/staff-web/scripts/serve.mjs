// Local server for the staff web app: serves dist/ and forwards /v1/* to the API, so the browser
// talks to one origin (no CORS). PORT (default 5180), API_URL (default http://localhost:3000),
// --proof serves dist-proof (the API-off build and the original design) on 5181.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const proofMode = process.argv.includes('--proof');
const defaultRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  proofMode ? 'dist-proof' : 'dist',
);
const port = Number(process.env.PORT ?? (proofMode ? 5181 : 5180));
// Each role's direct link opens that role's sign-in in the one-page app.
const ROLE_LINKS = {
  '/principal': '/#p-phone',
  '/vice-principal': '/#login/vp',
  '/admin': '/#login/admin',
  '/teaching-staff': '/#login/teacher',
  '/non-teaching-staff': '/#login/staff',
};
const defaultApi = new URL(process.env.API_URL ?? 'http://localhost:3000');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};

/**
 * Headers sent to the API. X-Forwarded-For is OVERWRITTEN with the address this server saw, never
 * passed through: the API (TRUST_PROXY=1 behind this server) takes its last entry as the client,
 * so a client-sent value must not survive. Other client-sent forwarding headers are dropped.
 */
export function upstreamHeaders(req, api) {
  const headers = { ...req.headers, host: api.host };
  // Same-origin for the browser; the API needs no CORS entry for this server.
  delete headers.origin;
  delete headers.referer;
  delete headers.forwarded;
  delete headers['x-real-ip'];
  delete headers['x-forwarded-host'];
  // shortcut: behind a hosting proxy (Render) this is the proxy's address, so all staff-web users
  // share one IP in the API's per-IP limits; add a trusted-proxy setting before real schools use it.
  headers['x-forwarded-for'] = req.socket.remoteAddress ?? '';
  headers['x-forwarded-proto'] = req.socket.encrypted ? 'https' : 'http';
  return headers;
}

function proxy(req, res, api) {
  const headers = upstreamHeaders(req, api);
  // A hosted API is https (staging on Render); the local one is http.
  const up = (api.protocol === 'https:' ? httpsRequest : request)(
    {
      protocol: api.protocol,
      hostname: api.hostname,
      port: api.port,
      method: req.method,
      path: req.url,
      headers,
    },
    (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    },
  );
  up.on('error', () => {
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        error: { code: 'api_unreachable', message: 'The server can’t be reached. Try again.' },
      }),
    );
  });
  req.pipe(up);
}

/**
 * Headers on every file: no MIME sniffing, no referrer, never framed. The app page (index.html)
 * also gets its Content-Security-Policy from the build (csp.txt). original.html, the design file
 * served only for the screenshot proof, gets none, so the proof compares against the design as is.
 * HSTS when the request came over HTTPS (TLS here, or HSTS=1 behind a TLS proxy).
 */
function securityHeaders(req, root, file) {
  const headers = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'x-frame-options': 'DENY',
  };
  const csp = join(root, 'csp.txt');
  if (file === join(root, 'index.html') && existsSync(csp)) {
    headers['content-security-policy'] = readFileSync(csp, 'utf8').trim();
  }
  if (req.socket.encrypted || process.env.HSTS === '1') {
    headers['strict-transport-security'] = 'max-age=31536000; includeSubDomains';
  }
  return headers;
}

/** The staff web server: static files from `root`, /v1/* forwarded to `api`. */
export function createStaffServer({ root = defaultRoot, api = defaultApi } = {}) {
  return createServer((req, res) => handle(req, res, root, api));
}

function handle(req, res, root, api) {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname.startsWith('/v1/') || url.pathname === '/v1') return proxy(req, res, api);
  const link = ROLE_LINKS[url.pathname.replace(/\/$/, '')];
  if (link) {
    res.writeHead(302, { location: link });
    return res.end();
  }
  let path;
  try {
    path = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain' });
    return res.end('Bad request');
  }
  const file = normalize(join(root, path));
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    return res.end('Not found');
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
    ...securityHeaders(req, root, file),
  });
  createReadStream(file).pipe(res);
}

// Listen only when run as a script (`node scripts/serve.mjs`), not when a test imports it.
const runAsScript =
  !!process.argv[1] &&
  resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (runAsScript) {
  createStaffServer().listen(port, () => {
    console.log(`Staff web app: http://localhost:${port}/  (API ${defaultApi.origin})`);
    console.log(
      'Role sign-in links: /principal, /vice-principal, /admin, /teaching-staff, /non-teaching-staff',
    );
  });
}
