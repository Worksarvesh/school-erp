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

- `OTP_PROVIDER=fixed` for every number (code `999999`) is refused unless `APP_ENV` is `development` or `test` and `NODE_ENV` is not `production`.
- `OTP_FIXED_PHONES` (comma list, E.164, e.g. `+919146324098`): with `OTP_PROVIDER=fixed`, only these numbers get the fixed code; every other number gets no OTP (`501 not_enabled`, the same answer whether or not an account exists). On staging and production `fixed` is allowed **only** with this list and an `OTP_FIXED_CODE` of your own (not `999999`); without the list the API refuses to start (2026-12-12, Play Store finding 5; replaces `ALLOW_FIXED_OTP_ON_STAGING`, which no longer turns anything on).
- `OTP_PROVIDER=disabled`: no OTP at all. `POST /v1/auth/otp/request` and `/otp/verify` answer `501 not_enabled` and no code is ever made, so everyone signs in with a password (the Principal with email or username and password). Allowed in development, test and staging; refused in production. This is what the public staging server runs (`docs/device-testing.md`): Principal OTP sign-in and Principal self-registration by phone wait for SMS.
- Until the SMS provider exists, production cannot start.
- At startup the API logs one line, e.g. `[Startup] APP_ENV=development OTP_PROVIDER=fixed swagger=on trustProxy=false otpFixedPhones=all` (never secrets, the code or the numbers; `otpFixedPhones` is how many numbers get the fixed code, `all` only in development and test).
- `start:prod` (`node dist/main`) reads no `.env` file: the host must set every variable.

## Security headers

- **API** (helmet, `src/security-headers.ts`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'` (only that: the API serves JSON, and Swagger UI in development needs its inline scripts), no `X-Powered-By`. `Strict-Transport-Security` only when `APP_ENV` is `staging` or `production`.
- **Staff web** (`scripts/serve.mjs`): the same three headers on every file; the page also gets the CSP the build writes to `dist/csp.txt` (`scripts/csp.mjs`: inline scripts by SHA-256 hash, no `'unsafe-eval'`, `frame-ancestors 'none'`). HSTS when served over TLS, or with `HSTS=1` behind a TLS-terminating proxy.

## Mobile app URLs

`EXPO_PUBLIC_STAFF_WEB_URL` (staff app) and `EXPO_PUBLIC_API_URL` (student app) have local `http://` fallbacks in development builds only. Preview and production builds (`EAS_BUILD_PROFILE=preview|production`, or `NODE_ENV=production`, as `expo export` sets) must set an `https://` address: each app's `app.config.js` (`packages/config/release-env.cjs`) refuses the build otherwise, and a release bundle without one refuses to start.

## Staging on Render (device testing)

`render.yaml` (Blueprint) defines two free web services in Singapore; step by step in `docs/device-testing.md`. The database is the Supabase dev project (ap-southeast-1), shared with local development. The deploy never runs migrations.

### API (`school-erp-api`, root `apps/api`)

| Variable                    | Value                                                                                                                         | Where           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `APP_ENV`                   | `staging` (Swagger off; HSTS on)                                                                                              | `render.yaml`   |
| `NODE_ENV`                  | `production`, set only in the start command (the build needs dev deps)                                                        | `render.yaml`   |
| `OTP_PROVIDER`              | `disabled`: no OTP; everyone signs in with a password                                                                         | `render.yaml`   |
| `TRUST_PROXY`               | `1`: Render's proxy is the one hop in front of the API                                                                        | `render.yaml`   |
| `API_PORT`                  | `10000` (Render's port)                                                                                                       | `render.yaml`   |
| `NODE_VERSION`              | `24`                                                                                                                          | `render.yaml`   |
| `DATABASE_URL`              | Supabase **transaction** pooler, app role, TLS verified (below)                                                               | Render (secret) |
| `CORS_ORIGINS`              | the staff-web URL, e.g. `https://school-erp-staff-web.onrender.com`                                                           | Render          |
| `JWT_ACCESS_SECRET`         | new for staging, 48 random bytes                                                                                              | Render (secret) |
| `OTP_HASH_SECRET`           | new for staging, 48 random bytes (unused while OTP is off, still required)                                                    | Render (secret) |
| `OTP_FIXED_PHONES`          | store review: `+919146324098` (the demo Principal) together with `OTP_PROVIDER=fixed`; only listed numbers get the fixed code | Render          |
| `OTP_FIXED_CODE`            | required with the list above: a 6-digit code of your own, never `999999` (the store demo uses `123456`)                       | Render (secret) |
| `SUPABASE_URL`              | `https://<project-ref>.supabase.co` (school logos in Supabase Storage)                                                        | Render          |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key; API server only, never in a client app                                                             | Render (secret) |
| `SUPABASE_STORAGE_BUCKET`   | `school-files`, a **private** bucket. Set all three, or logos go to Render's disk and vanish on redeploy                      | Render          |

- `MIGRATION_DATABASE_URL` is **not** set on Render: migrations and the seed run from your PC (`prisma migrate deploy`, `pnpm --filter api run seed`), so the owner role's password never leaves it.
- The startup line in the Render log must read `[Startup] APP_ENV=staging OTP_PROVIDER=disabled swagger=off trustProxy=1`.
- `CORS_ORIGINS` is only an allow-list: staff-web forwards `/v1` on its own origin and the phones are native apps, so neither needs CORS.
- `TRUST_PROXY=1` takes the last `X-Forwarded-For` entry, the one Render's proxy wrote, so a client cannot fake its IP. Render does not document its proxy chain; check the IPs in `audit_logs` after the first sign-ins (`docs/device-testing.md` step 9). Never raise the value without checking: a higher count trusts addresses a client can send.
- Known limit (`shortcut:` in `apps/staff-web/scripts/serve.mjs`): everyone using staff-web reaches the API from staff-web's address, so staff share one IP in the per-IP sign-in limits (300 per minute). Fine for a test with a few phones.

### Store builds use this server (production = staging)

The Play Store builds (`eas.json` production profile in both apps) point at this same API and staff-web; there is no separate production server (user decision, 2026-12-12, `docs/play-store/AUDIT.md` finding 29). From the moment a store build points at it:

- **Never run `reset:staging`.** It empties every school. Set `STORE_BUILD_LIVE=true` in the `.env` you run scripts from (and on Render): `reset:staging` then refuses to start.
- Re-running `seed:playstore` is safe (it is idempotent and touches only the demo school).
- Take a Supabase backup before every migration you apply.

### Supabase TLS (no verification turned off)

Supabase's pooler certificate is signed by Supabase's own root CA, which Node does not trust by default ("self-signed certificate in certificate chain"). The public CA is committed at `apps/api/certs/supabase-prod-ca-2021.crt` (Supabase Root 2021 CA, valid to 2031) and named in the connection string; pg loads it and verifies the server against it:

```
postgresql://school_erp_app.<project-ref>:<app-role-password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt
```

The path is relative to the working directory: Render runs the API from `apps/api`, so `certs/...` resolves there. On your PC keep the absolute path you use today (`sslrootcert=C:/school-erp/school-erp/prod-ca-2021.crt`) or point it at the committed copy. Use `sslmode=verify-full` (it is what `require` means in pg today, and stays strict in pg 9). Never `rejectUnauthorized=false` or `sslmode=no-verify`.

### Staff web (`school-erp-staff-web`, root `apps/staff-web`)

| Variable       | Value                                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `API_URL`      | the API's https URL, e.g. `https://school-erp-api.onrender.com`                                                                                                                                        |
| `HSTS`         | `1` (Render terminates TLS)                                                                                                                                                                            |
| `NODE_VERSION` | `24`                                                                                                                                                                                                   |
| `PORT`         | set by Render (10000)                                                                                                                                                                                  |
| `LEGAL_URL`    | optional, read at build time: where the privacy, terms and deletion pages live (default `https://school-erp-student-web.onrender.com`). The Student App reads `EXPO_PUBLIC_LEGAL_URL`; keep both equal |

Before every store upload run `node scripts/check-legal-urls.mjs` (with `LEGAL_URL` if set): the three legal pages must answer 200.

With OTP off, staff-web reads `GET /v1/auth/options` and sends the Principal to the password screen (email + password) instead of the phone screens.
