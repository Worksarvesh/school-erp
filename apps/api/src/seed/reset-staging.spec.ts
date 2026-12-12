import { KEEP_TABLES, resetPlan } from './reset-staging.js';

const URL_ = 'postgresql://owner.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres';
const OK = {
  APP_ENV: 'staging',
  MIGRATION_DATABASE_URL: URL_,
  RESET_STAGING_CONFIRM: 'aws-0-ap-southeast-1.pooler.supabase.com',
  SUPER_ADMIN_NAME: 'Pilot Admin',
  SUPER_ADMIN_EMAIL: 'Admin@Example.org',
  SUPER_ADMIN_PASSWORD: 'a-long-pilot-password-2026',
};

describe('reset:staging guards', () => {
  it('runs only on staging, with the database host typed as confirmation', () => {
    expect(resetPlan(OK).admin).toMatchObject({ email: 'admin@example.org', phone: null });
    for (const APP_ENV of ['development', 'test', 'production', undefined]) {
      expect(() => resetPlan({ ...OK, APP_ENV })).toThrow(/APP_ENV=staging/);
    }
    expect(() => resetPlan({ ...OK, RESET_STAGING_CONFIRM: undefined })).toThrow(
      /RESET_STAGING_CONFIRM=aws-0-ap-southeast-1/,
    );
    expect(() => resetPlan({ ...OK, RESET_STAGING_CONFIRM: 'localhost' })).toThrow(/CONFIRM/);
  });

  it('refuses once a store build points at the server', () => {
    expect(() => resetPlan({ ...OK, STORE_BUILD_LIVE: 'true' })).toThrow(/STORE_BUILD_LIVE/);
  });

  it('needs a valid Super Admin', () => {
    expect(() => resetPlan({ ...OK, SUPER_ADMIN_EMAIL: 'nope' })).toThrow(/SUPER_ADMIN_EMAIL/);
    expect(() => resetPlan({ ...OK, SUPER_ADMIN_NAME: ' ' })).toThrow(/SUPER_ADMIN_NAME/);
    expect(() => resetPlan({ ...OK, SUPER_ADMIN_PASSWORD: 'short' })).toThrow(/too weak/);
    expect(() => resetPlan({ ...OK, SUPER_ADMIN_PHONE: '98765' })).toThrow(/SUPER_ADMIN_PHONE/);
    expect(resetPlan({ ...OK, SUPER_ADMIN_PHONE: '+919876543210' }).admin.phone).toBe(
      '+919876543210',
    );
  });

  it('keeps the reference data', () => {
    expect(KEEP_TABLES).toEqual(
      expect.arrayContaining([
        '_prisma_migrations',
        'permissions',
        'role_permissions',
        'school_directory',
      ]),
    );
  });
});
