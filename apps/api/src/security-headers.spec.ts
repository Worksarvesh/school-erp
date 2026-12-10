import { createServer } from 'node:http';
import request from 'supertest';
import { securityHeaders } from './security-headers.js';

const appFor = (appEnv: 'development' | 'test' | 'staging' | 'production') => {
  const headers = securityHeaders({ appEnv });
  return createServer((req, res) => headers(req, res, () => res.end('{}')));
};

describe('API security headers (M5)', () => {
  it('sends nosniff, no-referrer, frame-ancestors none and DENY', async () => {
    const res = await request(appFor('development')).get('/x').expect(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['content-security-policy']).toBe("frame-ancestors 'none'");
    expect(res.headers['x-frame-options']).toBe('DENY');
  });

  it.each(['development', 'test'] as const)('no HSTS in %s (plain http locally)', async (env) => {
    const res = await request(appFor(env)).get('/x');
    expect(res.headers['strict-transport-security']).toBeUndefined();
  });

  it.each(['staging', 'production'] as const)('HSTS in %s', async (env) => {
    const res = await request(appFor(env)).get('/x');
    expect(res.headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
  });
});
