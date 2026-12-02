// Local server for the staff web app: serves dist/ and forwards /v1/* to the API, so the browser
// talks to one origin (no CORS). PORT (default 5180) and API_URL (default http://localhost:3000).
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const port = Number(process.env.PORT ?? 5180);
const api = new URL(process.env.API_URL ?? 'http://localhost:3000');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function proxy(req, res) {
  const headers = { ...req.headers, host: api.host };
  // Same-origin for the browser; the API needs no CORS entry for this server.
  delete headers.origin;
  delete headers.referer;
  const up = request(
    { protocol: api.protocol, hostname: api.hostname, port: api.port, method: req.method, path: req.url, headers },
    (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    },
  );
  up.on('error', () => {
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: { code: 'api_unreachable', message: 'The server can’t be reached. Try again.' } }));
  });
  req.pipe(up);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname.startsWith('/v1/') || url.pathname === '/v1') return proxy(req, res);
  if (url.pathname === '/') {
    res.writeHead(302, { location: '/principal/principal.html#welcome' });
    return res.end();
  }
  const file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    return res.end('Not found');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(port, () => {
  console.log(`Staff web app: http://localhost:${port}/  (API ${api.origin})`);
  console.log('Role pages: /principal/principal.html, /vice-principal/vice-principal.html, /admin/admin.html,');
  console.log('            /teaching-staff/teaching-staff.html, /non-teaching-staff/non-teaching-staff.html');
});
