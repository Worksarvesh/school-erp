/**
 * Where integration tests connect. They truncate tables, so they read only the TEST_* variables
 * (never DATABASE_URL / MIGRATION_DATABASE_URL, which may point at the Supabase dev database) and
 * refuse anything but the local `school_erp_test` database. No imports: vitest.config.int.ts uses it.
 */
const TEST_DB = 'school_erp_test';

/** `DATABASE_URL` -> TEST_DATABASE_URL (app role), `MIGRATION_DATABASE_URL` -> TEST_MIGRATION_DATABASE_URL (owner). */
export function testDbUrl(
  envName: 'DATABASE_URL' | 'MIGRATION_DATABASE_URL',
  env: Record<string, string | undefined> = process.env,
): string {
  const name = `TEST_${envName}`;
  const value = env[name];
  if (!value) {
    throw new Error(`${name} is not set. See docs/local-setup.md (integration tests).`);
  }
  const url = new URL(value);
  // Covers the Supabase poolers (*.supabase.com) and direct hosts (*.supabase.co).
  if (url.hostname.toLowerCase().includes('supabase.co')) {
    throw new Error(
      `${name} points at Supabase. Integration tests run only on the local Docker database.`,
    );
  }
  if (url.pathname !== `/${TEST_DB}`) {
    throw new Error(`${name} must name the ${TEST_DB} database.`);
  }
  return value;
}
