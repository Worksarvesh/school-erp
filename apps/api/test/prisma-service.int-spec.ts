import { afterAll, beforeAll, expect, it } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { testDbUrl } from './support/test-db-url.js';

// The API's own PrismaService (other suites replace it with a test client), on the test database.
let prisma: PrismaService;
const saved = process.env.DATABASE_URL;

beforeAll(() => {
  process.env.DATABASE_URL = testDbUrl('DATABASE_URL');
  prisma = new PrismaService();
});

afterAll(async () => {
  await prisma?.$disconnect();
  process.env.DATABASE_URL = saved;
});

it('a transaction waits more than 2 s for a free connection instead of failing', async () => {
  // Hold all 10 pooled connections for 3 s; the 11th transaction must wait for one.
  const busy = Array.from({ length: 10 }, () =>
    prisma.$transaction((tx) => tx.$executeRaw`SELECT pg_sleep(3)`),
  );
  await new Promise((resolve) => setTimeout(resolve, 200));
  const started = Date.now();
  const waited = prisma.$transaction(async (tx) => tx.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`);
  await expect(waited).resolves.toEqual([{ ok: 1 }]);
  expect(Date.now() - started).toBeGreaterThan(2_000);
  await Promise.all(busy);
}, 20_000);
