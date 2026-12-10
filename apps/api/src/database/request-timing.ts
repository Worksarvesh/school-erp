import { AsyncLocalStorage } from 'node:async_hooks';
import { performance } from 'node:perf_hooks';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type pg from 'pg';

/**
 * Dev/test-only latency measurement: per request, how many DB round trips it made, the time spent
 * waiting on them, and how many new connections it had to open. One JSON log line per request with
 * the route pattern only: never the URL, query string, body, query text or parameters, so no codes,
 * tokens, phone numbers or names reach the log.
 */
interface RequestDbStats {
  queries: number;
  dbMs: number;
  connects: number;
}

const store = new AsyncLocalStorage<RequestDbStats>();
const logger = new Logger('RequestTiming');

/** On only when asked for (LOG_REQUEST_TIMING=true) and only in development or test. */
export function requestTimingEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return (
    env.LOG_REQUEST_TIMING === 'true' && (env.APP_ENV === 'development' || env.APP_ENV === 'test')
  );
}

/** Counts every query (one round trip each) and every new connection made inside a request. */
export function instrumentPool(pool: pg.Pool): void {
  pool.on('connect', (client) => {
    // Emitted in the async context of the request that had to open this connection.
    const owner = store.getStore();
    if (owner) {
      owner.connects += 1;
    }
    const query = client.query.bind(client) as (...args: unknown[]) => unknown;
    (client as { query: unknown }).query = (...args: unknown[]) => {
      const stats = store.getStore();
      if (!stats) {
        return query(...args);
      }
      const started = performance.now();
      const done = () => {
        stats.queries += 1;
        stats.dbMs += performance.now() - started;
      };
      // pool.query() (Prisma's queries outside a transaction) calls client.query with a callback.
      const last = args.length - 1;
      const callback = args[last];
      if (typeof callback === 'function') {
        args[last] = (...cbArgs: unknown[]) => {
          done();
          return (callback as (...a: unknown[]) => unknown)(...cbArgs);
        };
        return query(...args);
      }
      const result = query(...args);
      if (result instanceof Promise) {
        result.then(done, done);
      }
      return result;
    };
  });
}

export function requestTimingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const stats: RequestDbStats = { queries: 0, dbMs: 0, connects: 0 };
  const started = performance.now();
  res.on('finish', () => {
    logger.log(
      JSON.stringify({
        requestId: (req as Request & { requestId?: string }).requestId,
        method: req.method,
        route: req.route ? `${req.baseUrl}${String(req.route.path)}` : 'unmatched',
        status: res.statusCode,
        ms: Math.round(performance.now() - started),
        dbQueries: stats.queries,
        dbMs: Math.round(stats.dbMs),
        connects: stats.connects,
      }),
    );
  });
  store.run(stats, next);
}
