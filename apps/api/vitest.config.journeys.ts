import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';
import { testDbUrl } from './test/support/test-db-url.js';

// User journeys, in process (supertest), on the local Docker test database only.
config({ path: '../../.env', quiet: true });

// Fails here, before any test or migration runs, if a TEST_* URL is missing or not local.
const testDatabaseUrl = testDbUrl('DATABASE_URL');
const testMigrationDatabaseUrl = testDbUrl('MIGRATION_DATABASE_URL');

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/journeys/*.journey.ts'],
    globalSetup: ['./test/support/migrate-test-db.ts'],
    reporters: ['default', './test/journeys/support/reporter.ts'],
    includeTaskLocation: true,
    testTimeout: 30_000,
    hookTimeout: 120_000,
    env: {
      APP_ENV: 'test',
      OTP_PROVIDER: 'fixed',
      DATABASE_URL: testDatabaseUrl,
      MIGRATION_DATABASE_URL: testMigrationDatabaseUrl,
      AUTH_RATE_LIMIT_PER_MINUTE: '10000',
      OTP_HASH_SECRET:
        process.env.OTP_HASH_SECRET ?? 'test-only-otp-hash-secret-not-used-elsewhere',
    },
    // Journeys share one test database.
    fileParallelism: false,
  },
});
