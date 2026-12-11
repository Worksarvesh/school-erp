# Password sign-in speed (Round 1, track D, bug 9)

Reported: password sign-in takes about 10 s on Render free (0.1 CPU shared, 512 MB). Measured on 2026-12-10 against a local Docker Postgres (`postgres:17.6-alpine`, port 5444); nothing was run on Render or Supabase, so the Render numbers below are estimates from measured CPU time and counted round trips.

## Where the time goes

A successful `POST /v1/auth/login` is: lookup, read credential, **argon2id verify**, write session, sign JWT.

| Item                                                                        | Measured / counted                   | Cost on Render free (estimate)                                                                      |
| --------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| DB round trips before (`LOG_REQUEST_TIMING`, `scripts/measure-latency.mjs`) | 11                                   | 11 x 20-80 ms = 0.2-0.9 s                                                                           |
| DB round trips after                                                        | 6                                    | 0.1-0.5 s                                                                                           |
| argon2id verify (m=19456 KiB, t=2, p=1, unchanged), median of 6, ms         | host 50                              | see next rows                                                                                       |
| same, Docker `--cpus=1` / `0.5` / `0.25` / `0.1`                            | 60-110 / 100-170 / 190-400 / 300-500 | 0.1 CPU: 0.3-0.5 s on this fast desktop CPU; a Render core is slower, so plan on 0.5-1 s            |
| Local request, warm (no network latency)                                    | 226 ms before, 50 ms after           | not representative of Render                                                                        |
| API boot to first answer, full CPU                                          | about 5 s                            | CPU-bound, so about 10x slower at 0.1 CPU (30-50 s, plus the free tier's wake-up after 15 min idle) |

The old path (11 round trips): `auth_find_login_user` (1) + credential read in a transaction (BEGIN, set_config, SELECT, COMMIT = 4) + session transaction (BEGIN, set_config, UPDATE users, INSERT session, INSERT audit, COMMIT = 6).

Reading of the numbers: a warm sign-in on the free tier should be about 1.5-2.5 s (argon2 0.5-1 s, round trips 0.7 s, rest of the request, which also shares the 0.1 CPU, 0.2 s). A 10 s sign-in therefore comes from things the code cannot shorten much: the first request after the free service sleeps (boot at 0.1 CPU), a pool with no warm connection (each new Supabase connection costs TCP + TLS + SCRAM, CPU-heavy at 0.1 CPU), and JIT warm-up. I could not reproduce those on a real Render instance.

## What changed

1. **Credential read in one round trip** (`readAsUser` in `database/school-context.ts`, used by `CredentialsService.verifyPassword`). One statement sets `app.user_id` (transaction-local, the implicit transaction of the statement) and runs the SELECT through a LATERAL join, so RLS still applies and nothing is left on the pooled connection. 4 round trips become 1. The query must compare a column with `c.uid`; a condition on `c` alone would be pushed down and run first (the isolation of this is tested).
2. **Sign-in writes in one statement** (`LocalAuthProvider.startPasswordSession`): the `users.last_login_at` update, the `sessions` insert and the `auth.login_succeeded` audit row are one SQL statement with data-modifying CTEs inside the same `withUserContext` transaction (BEGIN, set_config, statement, COMMIT). 6 round trips become 4, and the three rows still commit or fail together.

Unchanged on purpose: argon2 parameters (OWASP minimum, m=19 MiB, t=2, p=1), dummy hash for unknown or disabled accounts, no session caching (every request still checks `auth_session_active()`, so a revoked session dies at once), the failure path and OTP sign-in. No migration.

Tests: `test/login-fast-path.int-spec.ts` (RLS still hides other users' rows, no setting leaks to the next statement on a one-connection pool, the three written rows are exactly the old ones, wrong password writes nothing) plus the existing auth, sessions-live, accounts-setup and isolation suites.

## Which Render size gets sign-in under 1.5 s

Plan by CPU-ms per sign-in: about 80-100 ms argon2 plus 20-30 ms for the rest on one full core (Docker `--cpus=1`: 60-110 ms).

| Plan (Render pricing page, checked 2026-12-10 through third-party summaries; confirm on render.com) | CPU | Sign-in estimate (6 round trips at 60 ms = 0.36 s)               |
| --------------------------------------------------------------------------------------------------- | --- | ---------------------------------------------------------------- |
| Free                                                                                                | 0.1 | 1.5-2.5 s warm, 10 s after sleep or idle pool, 30-60 s cold boot |
| Starter, $7/month                                                                                   | 0.5 | about 0.7-0.9 s, always on, pool stays warm                      |
| Standard, $25/month, 2 GB                                                                           | 1   | about 0.6 s                                                      |

**Recommendation: Starter (0.5 CPU, 512 MB).** It removes the sleep and cold boot, keeps the pool warm, and puts argon2 at roughly 0.1-0.2 s. Standard buys only about 0.1 s more for login, so it is not needed for this bug. Memory: argon2 uses 19 MiB per concurrent verify; 512 MB is enough for a few concurrent sign-ins. On Free, expect about 2 s at best, no matter the code.

Further savings that need a decision (not done): a `SECURITY DEFINER` function returning the credential with the user lookup (1 more round trip fewer, but it gives the lookup role read access to every password hash); keeping the instance and the Supabase pooler in the same region (each round trip 20-80 ms is the other big lever).

## How to measure

```powershell
# API running with LOG_REQUEST_TIMING=true, APP_ENV=development, output saved to api.log
$env:PERF_ONLY = 'login'
node --env-file=../../.env scripts/measure-latency.mjs api.log label   # from apps/api
```

`PERF_ONLY=login` (added) skips the other rows. For argon2 under a CPU cap: `docker run --cpus=0.1 node:24-slim` with the `argon2` package, timing `argon2.verify` with the parameters above.
