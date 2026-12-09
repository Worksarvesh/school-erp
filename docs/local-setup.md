# Local setup (Windows PowerShell)

1. Install Git and Node.js 24. A version manager helps: `fnm` or `nvm-windows`.
2. Verify:
   ```powershell
   node -v      # v24.x
   git --version
   ```
3. Clone and install:
   ```powershell
   git clone <repository-url> school-erp
   cd school-erp
   corepack enable
   pnpm install
   ```
4. Copy the env template (only when an app needs it):
   ```powershell
   Copy-Item .env.example .env
   ```
   Then fill in your own local values. Never commit `.env`.
5. Start the local database (needs Docker Desktop running). Set the three `DB_*_PASSWORD` values in `.env` first, and use the same passwords in the two database URLs:

   ```powershell
   docker compose up -d --wait
   ```

   PostgreSQL 17 listens on `localhost:5434` with two databases, `school_erp` and `school_erp_test`, and three roles: `school_erp_owner` (migrations), `school_erp_app` (the API; no `BYPASSRLS`) and `school_erp_auth_lookup` (owns the pre-login lookup functions; cannot log in). The roles are created only when the volume is first created. To start over, run `docker compose down -v`, which deletes all local data.

   **Volume created before slice 2A?** It lacks `school_erp_auth_lookup`, so the 2A migration fails. Add the role once:

   ```powershell
   docker compose exec -T postgres psql -U postgres -d postgres -c "CREATE ROLE school_erp_auth_lookup NOLOGIN NOSUPERUSER NOBYPASSRLS; GRANT school_erp_auth_lookup TO school_erp_owner;"
   ```

6. Apply migrations to the dev database:
   ```powershell
   pnpm --filter api exec prisma migrate deploy
   ```
7. Set `JWT_ACCESS_SECRET` and `OTP_HASH_SECRET` (each at least 32 bytes) and `SEED_DEMO_PASSWORD` in `.env` (see `.env.example`; local OTP uses the fixed code `999999`), then load demo schools and users (safe to repeat):
   ```powershell
   pnpm --filter api run seed
   ```
8. Start the API; Swagger UI is at http://localhost:3000/docs. Try the endpoints with `docs/api/*.md`.
   ```powershell
   pnpm --filter api run start:dev
   ```
9. Run the API integration tests (needs the database from step 5). They truncate tables, so they connect only through `TEST_DATABASE_URL` (app role) and `TEST_MIGRATION_DATABASE_URL` (owner role), both pointing at the local `school_erp_test` database (see `.env.example`). `DATABASE_URL` and `MIGRATION_DATABASE_URL` are never used by them. `test:int` refuses to start if either `TEST_*` URL is missing, names a host containing `supabase.co` (also matches `supabase.com`), or names any other database:
   ```powershell
   pnpm --filter api run test:int
   ```
10. Run all checks:

```powershell
pnpm run check
```

## Dev database on Supabase instead of Docker

Used since 2026-12-03. Integration tests (step 9) still need the Docker test database: keep `TEST_DATABASE_URL` and `TEST_MIGRATION_DATABASE_URL` on `localhost:5434/school_erp_test`. They can never point at Supabase.

1. New project: leave **Enable Data API**, **Grant API access to new tables automatically** and **Enable RLS on new tables automatically** off. The API is the only way in, and the migrations do their own grants and RLS. Pick the Mumbai region (`ap-south-1`) for real school data.
2. In the SQL Editor, create the roles (replace both passwords; letters and digits only, because they go into URLs):

   ```sql
   CREATE ROLE school_erp_owner LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD 'OWNER_PASSWORD';
   CREATE ROLE school_erp_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD 'APP_PASSWORD';
   CREATE ROLE school_erp_auth_lookup NOLOGIN NOSUPERUSER NOBYPASSRLS;
   GRANT school_erp_auth_lookup TO school_erp_owner;
   GRANT school_erp_owner TO postgres;
   ALTER SCHEMA public OWNER TO school_erp_owner;
   REVOKE ALL ON SCHEMA public FROM PUBLIC;
   GRANT USAGE ON SCHEMA public TO school_erp_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE school_erp_owner IN SCHEMA public
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO school_erp_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE school_erp_owner IN SCHEMA public
     GRANT USAGE, SELECT ON SEQUENCES TO school_erp_app;
   ```

   Without the schema owner change, migrations fail with `permission denied for schema public`.

3. Download the CA certificate (Project Settings → Database → SSL Configuration) into the repo folder (`*.crt` is git-ignored). Then, in `.env`, use the pooler host from **Connect** (the transaction and session poolers share the host; only the port differs). The direct host is IPv6 only. The user name is `<role>.<project-ref>`:

   ```env
   DATABASE_URL=postgresql://school_erp_app.<ref>:<APP_PASSWORD>@<pooler-host>:6543/postgres?sslmode=require&sslrootcert=C:/school-erp/school-erp/prod-ca-2021.crt
   MIGRATION_DATABASE_URL=postgresql://school_erp_owner.<ref>:<OWNER_PASSWORD>@<pooler-host>:5432/postgres?sslmode=require&sslrootcert=C:/school-erp/school-erp/prod-ca-2021.crt
   ```

   `DATABASE_URL` (the running API) uses the **transaction pooler, port 6543**. `MIGRATION_DATABASE_URL` (migrations and the seed) stays on the **session pooler, port 5432**. The API is safe on the transaction pooler because every setting it makes is transaction-local (`set_config(..., true)`). Without `sslrootcert` the seed and API fail with `self-signed certificate in certificate chain`.

4. Run steps 6 to 8 above. Use `prisma migrate deploy`, never `db:migrate` (`migrate dev` needs a shadow database).

**Measuring latency.** The database is far away (about 55-60 ms per round trip from India to Singapore), so speed is mostly the number of sequential round trips per request. Start the API with `LOG_REQUEST_TIMING=true` (development or test only) and save its output to a file; each request then logs one line with `dbQueries` (round trips), `dbMs` and `connects` (new connections). `apps/api/scripts/measure-latency.mjs` signs in as the Sunrise Principal and two perf users ("Perf Test Admin", "Perf Test Student", created once by the Principal and reused) and prints a table of medians, warm and after a 16 s pause:

```powershell
cd apps/api
$env:LOG_REQUEST_TIMING = 'true'; $env:API_PORT = '3100'
node --env-file=../../.env dist/main.js > $env:TEMPpi.log
# second terminal, from apps/api
$env:PERF_API_URL = 'http://localhost:3100/v1'
node --env-file=../../.env scripts/measure-latency.mjs $env:TEMPpi.log before
```

**If `corepack enable` fails with a permission error:** open PowerShell as Administrator once, or run `npm install -g pnpm@12.16.1` instead.

**Line endings:** the repo enforces LF through `.gitattributes` and `.editorconfig`. Keep VS Code's end-of-line setting on LF.

**Testing conventions:** unit tests live next to the code as `*.test.ts`; tests run with Vitest in shared packages. The API will add integration tests against a real PostgreSQL instance.
