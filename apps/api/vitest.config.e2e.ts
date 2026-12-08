import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// AppModule needs DATABASE_URL.
config({ path: '../../.env', quiet: true });

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      // Pinned, so tests never depend on the developer's .env (APP_ENV and OTP_PROVIDER are required).
      APP_ENV: 'test',
      OTP_PROVIDER: 'fixed',
      // Test-only value (used unless .env sets one); never use it anywhere else.
      OTP_HASH_SECRET:
        process.env.OTP_HASH_SECRET ?? 'test-only-otp-hash-secret-not-used-elsewhere',
    },
  },
});
