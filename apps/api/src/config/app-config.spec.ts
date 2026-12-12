import { loadAppConfig, startupSummary, swaggerEnabled } from './app-config.js';

const SECRET = 'x'.repeat(32);
/** The minimum a development environment needs. */
const BASE = {
  APP_ENV: 'development',
  OTP_PROVIDER: 'fixed',
  JWT_ACCESS_SECRET: SECRET,
  OTP_HASH_SECRET: 'o'.repeat(32),
};

describe('loadAppConfig', () => {
  it('refuses a JWT secret shorter than 32 bytes, or a missing one', () => {
    expect(() => loadAppConfig({ ...BASE, JWT_ACCESS_SECRET: 'x'.repeat(31) })).toThrow(/32 bytes/);
    expect(() => loadAppConfig({ ...BASE, JWT_ACCESS_SECRET: undefined })).toThrow(/32 bytes/);
  });

  it('counts bytes, not characters', () => {
    // 16 two-byte characters = 32 bytes.
    expect(
      loadAppConfig({ ...BASE, JWT_ACCESS_SECRET: 'é'.repeat(16) }).jwtAccessSecret,
    ).toHaveLength(16);
  });

  it('has trust proxy off unless set; a hop count or proxy IPs/CIDRs when set', () => {
    expect(loadAppConfig(BASE).trustProxy).toBe(false);
    expect(loadAppConfig({ ...BASE, TRUST_PROXY: 'false' }).trustProxy).toBe(false);
    expect(loadAppConfig({ ...BASE, TRUST_PROXY: '1' }).trustProxy).toBe(1);
    expect(loadAppConfig({ ...BASE, TRUST_PROXY: '10.0.0.0/8, 192.0.2.7' }).trustProxy).toBe(
      '10.0.0.0/8,192.0.2.7',
    );
    expect(loadAppConfig({ ...BASE, TRUST_PROXY: 'fd00::/8' }).trustProxy).toBe('fd00::/8');
  });

  it('refuses trust proxy values that would trust a client-sent X-Forwarded-For', () => {
    for (const TRUST_PROXY of [
      'true',
      'loopback',
      '*',
      '10.0.0.0/33',
      '10.0.0.1/8/1',
      'proxy.local',
    ]) {
      expect(() => loadAppConfig({ ...BASE, TRUST_PROXY }), TRUST_PROXY).toThrow(/TRUST_PROXY/);
    }
  });

  it('refuses to start without an explicit APP_ENV (no silent development default)', () => {
    expect(() => loadAppConfig({ ...BASE, APP_ENV: undefined })).toThrow(/APP_ENV must be set/);
    expect(() => loadAppConfig({ ...BASE, APP_ENV: '' })).toThrow(/APP_ENV must be set/);
  });

  it('rejects an unknown APP_ENV and a non-numeric limit', () => {
    expect(() => loadAppConfig({ ...BASE, APP_ENV: 'prod' })).toThrow(/APP_ENV/);
    expect(() => loadAppConfig({ ...BASE, LOGIN_FAILURES_PER_WINDOW: 'lots' })).toThrow(
      /positive integer/,
    );
  });
});

describe('loadAppConfig: OTP (startup validation)', () => {
  it('allows the fixed provider (default code 999999) in development and test when chosen', () => {
    for (const APP_ENV of ['development', 'test']) {
      const config = loadAppConfig({ ...BASE, APP_ENV });
      expect(config.otpProvider).toBe('fixed');
      expect(config.otpFixedCode).toBe('999999');
    }
  });

  it('never defaults to the fixed provider, in any environment', () => {
    for (const APP_ENV of ['development', 'test', 'staging', 'production']) {
      expect(() => loadAppConfig({ ...BASE, APP_ENV, OTP_PROVIDER: undefined })).toThrow(
        /OTP_PROVIDER must be set/,
      );
    }
  });

  it('refuses a fixed code for every number in staging and production, even when chosen', () => {
    for (const APP_ENV of ['staging', 'production']) {
      expect(() => loadAppConfig({ ...BASE, APP_ENV, OTP_FIXED_CODE: '482913' })).toThrow(
        /for every number is allowed only when APP_ENV is development or test/,
      );
      // The old staging opt-in no longer turns on a global fixed code.
      expect(() =>
        loadAppConfig({
          ...BASE,
          APP_ENV,
          ALLOW_FIXED_OTP_ON_STAGING: 'true',
          OTP_FIXED_CODE: '482913',
        }),
      ).toThrow(/set OTP_FIXED_PHONES/);
    }
  });

  it('allows a fixed code on staging and production only for OTP_FIXED_PHONES, with its own code', () => {
    for (const APP_ENV of ['staging', 'production']) {
      const env = { ...BASE, APP_ENV, NODE_ENV: 'production', OTP_FIXED_PHONES: ' +919146324098 ' };
      const config = loadAppConfig({ ...env, OTP_FIXED_CODE: '123456' });
      expect(config.otpFixedCode).toBe('123456');
      expect(config.otpFixedPhones).toEqual(['+919146324098']);
      expect(() => loadAppConfig(env)).toThrow(/own OTP_FIXED_CODE/);
      expect(() => loadAppConfig({ ...env, OTP_FIXED_CODE: '999999' })).toThrow(
        /own OTP_FIXED_CODE/,
      );
      expect(() =>
        loadAppConfig({ ...env, OTP_FIXED_PHONES: ' , ', OTP_FIXED_CODE: '123456' }),
      ).toThrow(/set OTP_FIXED_PHONES/);
    }
  });

  it('refuses OTP_FIXED_PHONES entries that are not E.164', () => {
    for (const OTP_FIXED_PHONES of ['9146324098', '+91 9146324098', '+0123456789', '+91abc']) {
      expect(() => loadAppConfig({ ...BASE, OTP_FIXED_PHONES })).toThrow(/E.164/);
    }
    expect(
      loadAppConfig({ ...BASE, OTP_FIXED_PHONES: '+919146324098,+15551234567' }).otpFixedPhones,
    ).toEqual(['+919146324098', '+15551234567']);
  });

  it('keeps a fixed code for every number in development and test (no list)', () => {
    expect(loadAppConfig({ ...BASE, APP_ENV: 'development' }).otpFixedPhones).toEqual([]);
  });

  it('refuses a fixed code for every number when NODE_ENV=production, whatever APP_ENV says', () => {
    expect(() => loadAppConfig({ ...BASE, NODE_ENV: 'production' })).toThrow(
      /allowed only when APP_ENV is development or test/,
    );
  });

  it('refuses the sms provider (not built) and unknown providers', () => {
    expect(() => loadAppConfig({ ...BASE, OTP_PROVIDER: 'sms' })).toThrow(/not built yet/);
    expect(() => loadAppConfig({ ...BASE, OTP_PROVIDER: 'email' })).toThrow(/OTP_PROVIDER/);
  });

  it('allows the disabled provider (no OTP, password sign-in only) in staging, never production', () => {
    for (const APP_ENV of ['development', 'test', 'staging']) {
      const config = loadAppConfig({ ...BASE, APP_ENV, OTP_PROVIDER: 'disabled' });
      expect(config.otpProvider).toBe('disabled');
      expect(config.otpFixedCode).toBe('');
    }
    expect(
      loadAppConfig({
        ...BASE,
        APP_ENV: 'staging',
        NODE_ENV: 'production',
        OTP_PROVIDER: 'disabled',
      }).otpProvider,
    ).toBe('disabled');
    expect(() =>
      loadAppConfig({ ...BASE, APP_ENV: 'production', OTP_PROVIDER: 'disabled' }),
    ).toThrow(/not allowed in production/);
  });

  it('accepts a custom 6-digit fixed code and refuses anything else', () => {
    expect(loadAppConfig({ ...BASE, OTP_FIXED_CODE: '123456' }).otpFixedCode).toBe('123456');
    for (const OTP_FIXED_CODE of ['12345', '1234567', '12345a']) {
      expect(() => loadAppConfig({ ...BASE, OTP_FIXED_CODE })).toThrow(/6 digits/);
    }
  });

  it('requires an OTP hash secret of at least 32 bytes', () => {
    expect(() => loadAppConfig({ ...BASE, OTP_HASH_SECRET: undefined })).toThrow(/OTP_HASH_SECRET/);
    expect(() => loadAppConfig({ ...BASE, OTP_HASH_SECRET: 'short' })).toThrow(/OTP_HASH_SECRET/);
  });
});

describe('loadAppConfig: temporary passwords', () => {
  it('lasts 7 days unless TEMP_PASSWORD_TTL_DAYS says otherwise', () => {
    expect(loadAppConfig(BASE).tempPasswordTtlDays).toBe(7);
    expect(loadAppConfig({ ...BASE, TEMP_PASSWORD_TTL_DAYS: '3' }).tempPasswordTtlDays).toBe(3);
    expect(() => loadAppConfig({ ...BASE, TEMP_PASSWORD_TTL_DAYS: '0' })).toThrow(
      /positive integer/,
    );
  });
});

describe('startup summary and Swagger', () => {
  it('serves Swagger in development only', () => {
    expect(swaggerEnabled(loadAppConfig(BASE))).toBe(true);
    expect(swaggerEnabled(loadAppConfig({ ...BASE, APP_ENV: 'test' }))).toBe(false);
  });

  it('staging (the public test server): Swagger off, and the startup line says so', () => {
    const config = loadAppConfig({
      ...BASE,
      APP_ENV: 'staging',
      NODE_ENV: 'production',
      OTP_PROVIDER: 'disabled',
    });
    expect(swaggerEnabled(config)).toBe(false);
    expect(startupSummary(config)).toContain('APP_ENV=staging OTP_PROVIDER=disabled swagger=off');
  });

  it('names the environment, OTP provider and Swagger, and no secret or code', () => {
    const line = startupSummary(loadAppConfig({ ...BASE, OTP_FIXED_CODE: '424242' }));
    expect(line).toContain('APP_ENV=development');
    expect(line).toContain('OTP_PROVIDER=fixed');
    expect(line).toContain('swagger=on');
    for (const secret of [BASE.JWT_ACCESS_SECRET, BASE.OTP_HASH_SECRET, '424242']) {
      expect(line).not.toContain(secret);
    }
  });
});
