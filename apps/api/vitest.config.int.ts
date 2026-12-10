import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';
import { testDbUrl } from './test/support/test-db-url.js';

// Integration tests need the local Docker database (docker compose up -d --wait).
config({ path: '../../.env', quiet: true });

// Fails here, before any test or migration runs, if a TEST_* URL is missing or not local.
const testDatabaseUrl = testDbUrl('DATABASE_URL');
const testMigrationDatabaseUrl = testDbUrl('MIGRATION_DATABASE_URL');

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.int-spec.ts'],
    globalSetup: ['./test/support/migrate-test-db.ts'],
    env: {
      // Pinned, so tests never depend on the developer's .env (APP_ENV and OTP_PROVIDER are required).
      APP_ENV: 'test',
      OTP_PROVIDER: 'fixed',
      // Anything that still reads the plain variables gets the test database, never the dev one.
      DATABASE_URL: testDatabaseUrl,
      MIGRATION_DATABASE_URL: testMigrationDatabaseUrl,
      // Many logins from one IP; the per-IP limit has its own test with a low value.
      AUTH_RATE_LIMIT_PER_MINUTE: '10000',
      // Test-only value (used unless .env sets one); never use it anywhere else.
      OTP_HASH_SECRET:
        process.env.OTP_HASH_SECRET ?? 'test-only-otp-hash-secret-not-used-elsewhere',
    },
    // Files share one test database.
    fileParallelism: false,
  },
});
