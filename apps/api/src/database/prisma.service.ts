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
    const pool = new pg.Pool({ connectionString });
    if (requestTimingEnabled()) {
      instrumentPool(pool);
    }
    super({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
