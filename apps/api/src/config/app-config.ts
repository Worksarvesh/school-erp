import { isIP } from 'node:net';
import { Global, Module } from '@nestjs/common';

export interface AppConfig {
  appEnv: 'development' | 'test' | 'staging' | 'production';
  jwtAccessSecret: string;
  /**
   * Express `trust proxy`: false (default), a hop count, or a comma-separated list of the proxies'
   * IPs/CIDRs. Never `true` (that trusts any X-Forwarded-For a client sends).
   */
  trustProxy: false | number | string;
  /** Requests per minute per IP and subject (identifier, phone or refresh session) on auth routes. */
  authRateLimitPerMinute: number;
  /** Requests per minute per IP on auth routes, across all subjects (one school NAT shares this). */
  authIpRateLimitPerMinute: number;
  /** Failed logins per identifier per 15 minutes before 429. */
  loginFailuresPerWindow: number;
  /**
   * Who delivers OTP codes. `fixed`: the code is `otpFixedCode` and nothing is sent (interim, until
   * real SMS exists; for every number only in development and test, elsewhere only for
   * `otpFixedPhones`). `disabled`: no
   * OTP at all, the OTP routes answer 501 `not_enabled` and sign-in is by password only (a public
   * staging server; never production). `sms`: reserved, not built yet.
   */
  otpProvider: 'fixed' | 'disabled';
  otpFixedCode: string;
  /**
   * With `fixed`: the only phone numbers (E.164) that get the fixed code; every other number gets
   * no OTP (501 `not_enabled`). Empty = every number, allowed only in development and test.
   */
  otpFixedPhones: string[];
  /** HMAC key for stored OTP hashes, so a leaked row cannot be brute-forced offline. */
  otpHashSecret: string;
  /** Days a temporary password (new account or reset) works for sign-in before a new one is needed. */
  tempPasswordTtlDays: number;
}

export const APP_CONFIG = Symbol('APP_CONFIG');
export const JWT_ISSUER = 'school-erp-api';
export const JWT_AUDIENCE = 'school-erp';
const MIN_SECRET_BYTES = 32;
const APP_ENVS = ['development', 'test', 'staging', 'production'] as const;
const DEFAULT_FIXED_OTP = '999999';
const FIXED_OTP_ENVS: readonly AppConfig['appEnv'][] = ['development', 'test'];
// Production needs real OTP delivery (SMS); until it exists, production cannot start.
const DISABLED_OTP_ENVS: readonly AppConfig['appEnv'][] = ['development', 'test', 'staging'];

/** Reads and checks configuration. Throws, so the app refuses to start on bad config. */
export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const secret = requireSecret(env, 'JWT_ACCESS_SECRET');

  // No default: a deploy that forgets APP_ENV must not quietly run as development.
  const appEnv = env.APP_ENV as AppConfig['appEnv'];
  if (!APP_ENVS.includes(appEnv)) {
    throw new Error(`APP_ENV must be set to one of ${APP_ENVS.join(', ')}`);
  }

  return {
    appEnv,
    jwtAccessSecret: secret,
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    authRateLimitPerMinute: positiveInt(env.AUTH_RATE_LIMIT_PER_MINUTE, 20),
    authIpRateLimitPerMinute: positiveInt(env.AUTH_IP_RATE_LIMIT_PER_MINUTE, 300),
    loginFailuresPerWindow: positiveInt(env.LOGIN_FAILURES_PER_WINDOW, 5),
    ...loadOtpConfig(env, appEnv),
    otpHashSecret: requireSecret(env, 'OTP_HASH_SECRET'),
    tempPasswordTtlDays: positiveInt(env.TEMP_PASSWORD_TTL_DAYS, 7),
  };
}

function loadOtpConfig(
  env: NodeJS.ProcessEnv,
  appEnv: AppConfig['appEnv'],
): Pick<AppConfig, 'otpProvider' | 'otpFixedCode' | 'otpFixedPhones'> {
  // Always explicit, in every environment: a missing value never turns the fixed code on.
  const provider = env.OTP_PROVIDER ?? '';
  if (provider === 'sms') {
    throw new Error('OTP_PROVIDER=sms is not built yet');
  }
  if (provider === 'disabled') {
    if (!DISABLED_OTP_ENVS.includes(appEnv)) {
      throw new Error('OTP_PROVIDER=disabled is not allowed in production (it needs sms)');
    }
    return { otpProvider: provider, otpFixedCode: '', otpFixedPhones: [] };
  }
  if (provider !== 'fixed') {
    throw new Error('OTP_PROVIDER must be set to "fixed" or "disabled" (sms is not built yet)');
  }
  const phones = parseFixedPhones(env.OTP_FIXED_PHONES);
  const devOrTest = FIXED_OTP_ENVS.includes(appEnv) && env.NODE_ENV !== 'production';
  // Hard guard: a well-known code must never protect every account on a real server. Outside
  // development and test it applies only to the listed numbers (the store reviewer's demo account).
  if (!devOrTest && phones.length === 0) {
    throw new Error(
      'OTP_PROVIDER=fixed for every number is allowed only when APP_ENV is development or test; ' +
        'on staging or production set OTP_FIXED_PHONES (E.164 list) so it applies only to those numbers',
    );
  }
  // A public server must not use the default code everyone knows.
  if (!devOrTest && (!env.OTP_FIXED_CODE || env.OTP_FIXED_CODE === DEFAULT_FIXED_OTP)) {
    throw new Error(
      'A fixed OTP outside development and test needs its own OTP_FIXED_CODE (not 999999)',
    );
  }
  const code = env.OTP_FIXED_CODE || DEFAULT_FIXED_OTP;
  if (!/^\d{6}$/.test(code)) {
    throw new Error('OTP_FIXED_CODE must be 6 digits');
  }
  return { otpProvider: provider, otpFixedCode: code, otpFixedPhones: phones };
}

/** OTP_FIXED_PHONES: comma list of E.164 numbers (+91...). Empty or unset = none. */
function parseFixedPhones(value: string | undefined): string[] {
  const phones = (value ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  for (const p of phones) {
    if (!/^\+[1-9]\d{7,14}$/.test(p)) {
      throw new Error(`OTP_FIXED_PHONES must be E.164 numbers like +919876543210, got "${p}"`);
    }
  }
  return phones;
}

/** Swagger UI and JSON are served in development only (never test, staging or production). */
export const swaggerEnabled = (config: AppConfig): boolean => config.appEnv === 'development';

/** One startup line: environment, OTP provider and Swagger. Never secrets or the OTP code. */
export function startupSummary(config: AppConfig): string {
  // The count of fixed-OTP numbers, never the numbers themselves (personal data).
  const fixedFor = config.otpProvider === 'fixed' ? config.otpFixedPhones.length || 'all' : 0;
  return `APP_ENV=${config.appEnv} OTP_PROVIDER=${config.otpProvider} swagger=${
    swaggerEnabled(config) ? 'on' : 'off'
  } trustProxy=${String(config.trustProxy)} otpFixedPhones=${fixedFor}`;
}

function requireSecret(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name] ?? '';
  if (Buffer.byteLength(value, 'utf8') < MIN_SECRET_BYTES) {
    throw new Error(`${name} must be at least ${MIN_SECRET_BYTES} bytes`);
  }
  return value;
}

function parseTrustProxy(value: string | undefined): false | number | string {
  if (!value || value === 'false') return false;
  if (/^\d+$/.test(value)) return Number(value);
  const entries = value.split(',').map((e) => e.trim());
  // Only the proxies' own addresses: `true`, `loopback` and the like would trust spoofed headers too.
  if (!entries.every(isIpOrCidr)) {
    throw new Error(
      'TRUST_PROXY must be false, a hop count, or a comma-separated list of IPs/CIDRs',
    );
  }
  return entries.join(',');
}

function isIpOrCidr(entry: string): boolean {
  const [ip = '', bits, ...rest] = entry.split('/');
  const version = isIP(ip);
  if (version === 0 || rest.length > 0) return false;
  if (bits === undefined) return true;
  return /^\d{1,3}$/.test(bits) && Number(bits) <= (version === 4 ? 32 : 128);
}

function positiveInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`Expected a positive integer, got "${value}"`);
  }
  return n;
}

@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: () => loadAppConfig() }],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
