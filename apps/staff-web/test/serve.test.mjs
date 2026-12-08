// The staff web server (scripts/serve.mjs), run for real against a fake API.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { createServer as createNetServer } from 'node:net';
import { test } from 'node:test';
import { createStaffServer } from '../scripts/serve.mjs';

/** Starts a fake API that records the headers it receives, and the staff server in front of it. */
async function start() {
  const seen = [];
  const api = createServer((req, res) => {
    seen.push(req.headers);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{}');
  }).listen(0, '127.0.0.1');
  await once(api, 'listening');
  const staff = createStaffServer({
    root: new URL('../dist', import.meta.url).pathname,
    api: new URL(`http://127.0.0.1:${api.address().port}`),
  }).listen(0, '127.0.0.1');
  await once(staff, 'listening');
  const close = () => Promise.all([api, staff].map((s) => new Promise((r) => s.close(r))));
  return { seen, port: staff.address().port, close };
}

function get(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port, path, headers }, (res) => {
      res.resume();
      res.on('end', () => resolve(res));
    })
      .on('error', reject)
      .end();
  });
}

test('X-Forwarded-For sent by the client is overwritten with the real socket address', async () => {
  const s = await start();
  try {
    await get(s.port, '/v1/me', {
      'x-forwarded-for': '203.0.113.66',
      'x-real-ip': '203.0.113.67',
      forwarded: 'for=203.0.113.68',
    });
    const h = s.seen[0];
    assert.equal(h['x-forwarded-for'], '127.0.0.1');
    assert.equal(h['x-real-ip'], undefined);
    assert.equal(h.forwarded, undefined);
    assert.equal(h['x-forwarded-proto'], 'http');
  } finally {
    await s.close();
  }
});

test('X-Forwarded-For is set even when the client sends none', async () => {
  const s = await start();
  try {
    await get(s.port, '/v1/auth/login');
    assert.equal(s.seen[0]['x-forwarded-for'], '127.0.0.1');
  } finally {
    await s.close();
  }
});

test('static files carry the security headers; the page also its CSP (M5)', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const root = mkdtempSync(join(tmpdir(), 'staff-web-'));
  writeFileSync(join(root, 'index.html'), '<!DOCTYPE html>');
  writeFileSync(join(root, 'app.js'), '');
  writeFileSync(join(root, 'csp.txt'), "default-src 'self'; frame-ancestors 'none'\n");
  const staff = createStaffServer({ root, api: new URL('http://127.0.0.1:9') }).listen(
    0,
    '127.0.0.1',
  );
  await once(staff, 'listening');
  const { port } = staff.address();
  try {
    const page = await get(port, '/');
    const js = await get(port, '/app.js');
    for (const res of [page, js]) {
      assert.equal(res.headers['x-content-type-options'], 'nosniff');
      assert.equal(res.headers['referrer-policy'], 'no-referrer');
      assert.equal(res.headers['x-frame-options'], 'DENY');
      assert.equal(res.headers['strict-transport-security'], undefined); // plain http
    }
    assert.equal(
      page.headers['content-security-policy'],
      "default-src 'self'; frame-ancestors 'none'",
    );
    assert.equal(js.headers['content-security-policy'], undefined);
  } finally {
    await new Promise((r) => staff.close(r));
  }
});

test('an https API_URL is reached over TLS (the hosted API), not refused as a protocol', async () => {
  // A raw socket stands in for the API: the first byte a TLS client sends is 0x16 (handshake).
  const firstBytes = [];
  const api = createNetServer((socket) => {
    socket.once('data', (d) => {
      firstBytes.push(d[0]);
      socket.destroy();
    });
  }).listen(0, '127.0.0.1');
  await once(api, 'listening');
  const staff = createStaffServer({
    root: new URL('../dist', import.meta.url).pathname,
    api: new URL(`https://127.0.0.1:${api.address().port}`),
  }).listen(0, '127.0.0.1');
  await once(staff, 'listening');
  try {
    const res = await get(staff.address().port, '/v1/auth/options');
    assert.equal(res.statusCode, 502); // the fake API ends the handshake: unreachable, no crash
    assert.deepEqual(firstBytes, [0x16]);
  } finally {
    await Promise.all([api, staff].map((s) => new Promise((r) => s.close(r))));
  }
});
