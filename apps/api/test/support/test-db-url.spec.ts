import { testDbUrl } from './test-db-url.js';

const local = 'postgresql://school_erp_owner:pw@localhost:5434/school_erp_test';

describe('testDbUrl', () => {
  it('reads only the TEST_* variable for the role', () => {
    const env = { MIGRATION_DATABASE_URL: 'postgresql://x@elsewhere/school_erp_test' };
    expect(() => testDbUrl('MIGRATION_DATABASE_URL', env)).toThrow(
      /TEST_MIGRATION_DATABASE_URL is not set/,
    );
    expect(testDbUrl('MIGRATION_DATABASE_URL', { TEST_MIGRATION_DATABASE_URL: local })).toBe(local);
  });

  it.each([
    'postgresql://u.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:5432/school_erp_test',
    'postgresql://u:pw@db.ref.SUPABASE.co:5432/school_erp_test',
  ])('refuses Supabase hosts: %s', (url) => {
    expect(() => testDbUrl('DATABASE_URL', { TEST_DATABASE_URL: url })).toThrow(/Supabase/);
  });

  it('refuses any database but school_erp_test', () => {
    const dev = 'postgresql://u:pw@localhost:5434/school_erp';
    expect(() => testDbUrl('DATABASE_URL', { TEST_DATABASE_URL: dev })).toThrow(/school_erp_test/);
  });
});
