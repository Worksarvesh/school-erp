# Environment separation

| Environment | Purpose                                     | Database                              | Deploy                                 |
| ----------- | ------------------------------------------- | ------------------------------------- | -------------------------------------- |
| local       | Developer machines                          | Local or personal dev database        | Manual                                 |
| staging     | Pre-release verification, test schools only | Separate database/project             | Automatic from `main` (when CD exists) |
| production  | Real schools                                | Separate database/project, backups on | Manual approval required               |

Rules: separate database and credentials per environment; no production data in dev or staging; staging uses synthetic data; each environment has its own secrets.

## Required API settings (fail closed)

The API refuses to start unless these are set explicitly; nothing defaults to development.

| Setting         | development   | test (CI, `test:int`, `test:e2e`)     | staging                  | production               |
| --------------- | ------------- | ------------------------------------- | ------------------------ | ------------------------ |
| `APP_ENV`       | `development` | `test` (pinned in the vitest configs) | `staging`                | `production`             |
| `NODE_ENV`      | `development` | unset or `test`                       | `production`             | `production`             |
| `OTP_PROVIDER`  | `fixed`       | `fixed` (pinned)                      | `disabled`               | `sms` (not built yet)    |
| Swagger `/docs` | on            | off                                   | off                      | off                      |
| `TRUST_PROXY`   | `false`       | `false`                               | hop count or proxy CIDRs | hop count or proxy CIDRs |

- `OTP_PROVIDER=fixed` (every code `999999`) is refused unless `APP_ENV` is `development` or `test` and `NODE_ENV` is not `production`.
- `OTP_PROVIDER=disabled`: no OTP at all. `POST /v1/auth/otp/request` and `/otp/verify` answer `501 not_enabled` and no code is ever made, so everyone signs in with a password (the Principal with email or username and password). Allowed in development, test and staging; refused in production. This is what the public staging server runs (`docs/device-testing.md`): Principal OTP sign-in and Principal self-registration by phone wait for SMS.
- Until the SMS provider exists, production cannot start.
- At startup the API logs one line, e.g. `[Startup] APP_ENV=development OTP_PROVIDER=fixed swagger=on trustProxy=false` (never secrets or the code).
- `start:prod` (`node dist/main`) reads no `.env` file: the host must set every variable.

## Security headers

- **API** (helmet, `src/security-headers.ts`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'` (only that: the API serves JSON, and Swagger UI in development needs its inline scripts), no `X-Powered-By`. `Strict-Transport-Security` only when `APP_ENV` is `staging` or `production`.
- **Staff web** (`scripts/serve.mjs`): the same three headers on every file; the page also gets the CSP the build writes to `dist/csp.txt` (`scripts/csp.mjs`: inline scripts by SHA-256 hash, no `'unsafe-eval'`, `frame-ancestors 'none'`). HSTS when served over TLS, or with `HSTS=1` behind a TLS-terminating proxy.

## Mobile app URLs

`EXPO_PUBLIC_STAFF_WEB_URL` (staff app) and `EXPO_PUBLIC_API_URL` (student app) have local `http://` fallbacks in development builds only. Preview and production builds (`EAS_BUILD_PROFILE=preview|production`, or `NODE_ENV=production`, as `expo export` sets) must set an `https://` address: each app's `app.config.js` (`packages/config/release-env.cjs`) refuses the build otherwise, and a release bundle without one refuses to start.
