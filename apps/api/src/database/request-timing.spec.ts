import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type pg from 'pg';
import { instrumentPool, requestTimingEnabled, requestTimingMiddleware } from './request-timing.js';

describe('request timing', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is on only when asked for, and never in staging or production', () => {
    const on = { LOG_REQUEST_TIMING: 'true' };
    expect(requestTimingEnabled({ ...on, APP_ENV: 'development' })).toBe(true);
    expect(requestTimingEnabled({ ...on, APP_ENV: 'test' })).toBe(true);
    expect(requestTimingEnabled({ ...on, APP_ENV: 'staging' })).toBe(false);
    expect(requestTimingEnabled({ ...on, APP_ENV: 'production' })).toBe(false);
    expect(requestTimingEnabled({ APP_ENV: 'development' })).toBe(false);
  });

  it('logs the route pattern, never the URL, query string or body', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const res = Object.assign(new EventEmitter(), { statusCode: 200 }) as unknown as Response;
    const req = {
      method: 'POST',
      baseUrl: '',
      url: '/v1/auth/otp/verify?phone=+919000010101',
      originalUrl: '/v1/auth/otp/verify?phone=+919000010101',
      body: { phone: '+919000010101', code: '999999' },
      route: { path: '/v1/auth/otp/verify' },
      requestId: 'req-12345678',
    } as unknown as Request;
    requestTimingMiddleware(req, res, (() => undefined) as NextFunction);
    (res as unknown as EventEmitter).emit('finish');

    const line = String(log.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toMatchObject({ route: '/v1/auth/otp/verify', status: 200 });
    expect(line).not.toContain('919000010101');
    expect(line).not.toContain('999999');
  });

  it('counts promise and callback queries, and new connections, of the request only', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const pool = new EventEmitter() as unknown as pg.Pool;
    instrumentPool(pool);
    const client = {
      query: (_sql: string, cb?: () => void) => (cb ? void setImmediate(cb) : Promise.resolve()),
    };
    const res = Object.assign(new EventEmitter(), { statusCode: 200 }) as unknown as Response;
    const req = { method: 'GET', baseUrl: '', route: { path: '/v1/me' } } as unknown as Request;

    await new Promise<void>((resolve) => {
      requestTimingMiddleware(req, res, (async () => {
        (pool as unknown as EventEmitter).emit('connect', client);
        await client.query('SELECT 1');
        await new Promise<void>((cb) => client.query('SELECT 2', cb));
        resolve();
      }) as unknown as NextFunction);
    });
    await client.query('SELECT 3'); // outside the request: not counted
    (res as unknown as EventEmitter).emit('finish');

    expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toMatchObject({ dbQueries: 2, connects: 1 });
  });
});
