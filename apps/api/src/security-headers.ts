import helmet, { type HelmetOptions } from 'helmet';
import type { AppConfig } from './config/app-config.js';

/**
 * Response headers for every API response (security hardening M5). The API serves JSON, plus
 * Swagger UI in development, which needs its own inline scripts: so the policy only forbids
 * framing. HSTS is sent where the API is served over HTTPS (staging, production).
 */
export function helmetOptions(config: Pick<AppConfig, 'appEnv'>): HelmetOptions {
  return {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: helmet.contentSecurityPolicy.dangerouslyDisableDefaultSrc,
        frameAncestors: ["'none'"],
      },
    },
    strictTransportSecurity:
      config.appEnv === 'staging' || config.appEnv === 'production'
        ? { maxAge: 31_536_000, includeSubDomains: true }
        : false,
    referrerPolicy: { policy: 'no-referrer' },
    xFrameOptions: { action: 'deny' },
  };
}

export const securityHeaders = (config: Pick<AppConfig, 'appEnv'>) => helmet(helmetOptions(config));
