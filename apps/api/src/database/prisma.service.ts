import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { instrumentPool, requestTimingEnabled } from './request-timing.js';

/**
 * Prisma client connected as the app role (no BYPASSRLS). Tenant data is only visible inside
 * withSchoolContext() / withUserContext().
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set. See docs/local-setup.md.');
    }
    const pool = new pg.Pool({
      connectionString,
      // Supabase free plan: the pooler keeps 15 server connections per role; 10 leaves room for a
      // second API process or a test run on the same role.
      max: 10,
      // Opening a connection to a remote pooler costs several round trips (TCP, TLS, SCRAM); pg's
      // default drops idle connections after 10 s, so after any short pause each request paid that.
      idleTimeoutMillis: 5 * 60_000,
      // Notice a connection the network dropped silently, instead of hanging on it.
      keepAlive: true,
    });
    if (requestTimingEnabled()) {
      instrumentPool(pool);
    }
    super({
      adapter: new PrismaPg(pool, { disposeExternalPool: true }),
      // The remote pooler sometimes stalls for 2-5 s; Prisma's defaults (wait 2 s for a connection,
      // 5 s per transaction) turned such a stall into a 500. A stall now only makes a request slower.
      transactionOptions: { maxWait: 5_000, timeout: 15_000 },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
