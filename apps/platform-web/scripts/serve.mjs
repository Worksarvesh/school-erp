// Local server for the platform web app: serves public/ and forwards /v1/* to the API, so the
// browser talks to one origin (no CORS). PORT (default 5182), API_URL (default http://localhost:3000).
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const port = Number(process.env.PORT ?? 5182);
const api = new URL(process.env.API_URL ?? 'http://localhost:3000');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};
// Internal tool: keep it out of search engines and frames, and allow only its own scripts.
const SECURITY = {
  'x-robots-tag': 'noindex, nofollow',
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'",
};

function proxy(req, res) {
  const headers = { ...req.headers, host: api.host };
  delete headers.origin;
  delete headers.referer;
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

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname.startsWith('/v1/') || url.pathname === '/v1') return proxy(req, res);
  let path;
  try {
    path = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain' });
    return res.end('Bad request');
  }
  const file = normalize(join(root, path));
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain', ...SECURITY });
    return res.end('Not found');
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
    ...SECURITY,
  });
  createReadStream(file).pipe(res);
}).listen(port, () => {
  console.log(`Platform web app: http://localhost:${port}/  (API ${api.origin})`);
});
