# CLAUDE.md

Rules for every session working in this repo. Source of truth: **System design v1** (`docs/system-design/School_System_design.pdf`, searchable text copy in `docs/system-design/system-design-v1.md`). If code, docs and this file disagree, stop and ask; do not pick one silently.

## Current step

**Latest (2026-12-09, not pushed).** **Phase 2 approvals done (branch `fix/speed-approvals`, decided by the user):** an Admin's academic setup (year, classes, sections, subjects, class subjects, timings, mediums, section medium, profile, syllabus publish) is a `setup_change` / `academic_year` request applied on approval (academic year: Principal only); the Admin role lost `academics.manage` (new `academics.request_change`, `syllabus.edit`); every active Principal and VP of a main school is a member of its Admin workspaces (trigger, backfill); `GET /approvals/inbox` for Principal and VP; staff app wired (docs/api/3b-approvals.md, decisions "Setup changes go through approval; Vice Principals in Admin workspaces"). Migration `20261213100000_setup_approvals_workspace_leaders` is applied on Docker only: the user applies it on Supabase together with the push and redeploy (docs/device-testing.md step 4). Next: Phase 3 (teacher assignments visible, Slice 5 attendance), plan first. **Speed phase 1 (2026-12-08, branch `fix/speed-approvals` from `chore/device-testing`, not pushed):** dev-only request timing (`LOG_REQUEST_TIMING`, `scripts/measure-latency.mjs`, `docs/local-setup.md` "Measuring latency"); pg pool kept warm (idle 5 min, max 10); the session check also returns the temporary-password flag (migration `20261212100000_session_must_change_password`, applied on Supabase by the user); one-statement access check; sign-in writes in one transaction; list lookups inside the list's transaction. **Security hardening done** (branch `fix/security-hardening`, one commit per audit finding H1, H2, H3, M1, M2, M5, L1, L4). **S1 Student App sign-in done** (branch `feat/student-auth` from `fix/security-hardening`, not pushed; scope decided by the user): **no parent login in V1** (decisions "Parent login out of V1, guardian = contact fields only"; the parent-login version is kept only on local branch `backup/s1-parent-login`). Students sign in with username + password and must replace a temporary password first; `GET /v1/me/student`; guardian name, mobile and relation are contact fields on the student (migration `20261211100000_student_guardian_relation`). The Student App (no role select) uses the real API for sign-in, Home header, Profile and Syllabus; the rest stays mock behind `USE_MOCK_DATA_FOR_UNWIRED_SCREENS` (`docs/api/student-auth.md`). Earlier (2026-12-07): **i18n done** (branch `feat/i18n`): staff web DOM translator and `PATCH /v1/me/preferences` (`1f80a2c`), student app en/hi/mr with the sign-in language pick, the V1 feature flag (Fees, Puzzle, Sports off) and tests (`3a660f3`), 40 s OTP resend cooldown with `retryAfterSeconds` (`3fba2fc`). **Curriculum catalogue done** (branch `feat/curriculum-catalogue` from `feat/i18n`): `curriculum_textbooks` / `curriculum_chapters` (global reference data, loaded out of band with `load.sql`) and read-only `GET /v1/curriculum/textbooks`, `/textbooks/:bookId`, `/subjects` (`docs/api/curriculum.md`, decisions "Curriculum catalogue (eBalbharati)"). **Partial-index fix done** (branch `fix/schema-partial-indexes` from `feat/curriculum-catalogue`): the four hand-written partial unique indexes are declared in `schema.prisma`, so `prisma migrate diff` is empty. **Student app V1 navigation done** (branch `feat/student-v1-nav` from `fix/schema-partial-indexes`, decided by the user): the approved floating bar stays; behind the V1 feature flag (`src/config/features.ts`, all off) Community (group messaging; communication is out of V1), the Career guidance card and the Assignments tile (homework submissions; V1 homework is completion only) are hidden with their routes, so V1 shows Home, Academic, Profile tabs; Events, Exam, Syllabus and the notifications bell stay. **School profile and syllabus in progress** (branch `feat/school-syllabus` from `feat/student-v1-nav`, rules decided by the user): phase A done (migration `20261208100000_school_profile_syllabus`: school board/minority profile, `school_mediums`, `sections.school_medium_id`, `syllabi`, `syllabus_chapters`, permission `syllabus.view_own`; `docs/api/school-syllabus.md`, decisions "School profile and school syllabus"). Phase B done (design screens added to `design/school-app-v2.html` at the user's explicit request: school profile first-run step, section medium, per-subject syllabus editor; student app Syllabus shows published chapters only, no teaching progress, with a not-published empty state; mock only). Phase B review fixes (2026-12-09): suggestions by subject alias map (semi-English English books only for Mathematics/Science subjects), chapter `topics text[]` (migration `20261209100000_syllabus_chapter_topics`), medium order, sections-without-medium warning, subject names never translated, parent empty state. Medium and language names translated in hi/mr (`languages.json`, staff web `[data-i18n-medium]`). Phase C1 done: staff-web wired to the profile, mediums, section medium and syllabus API (`src/bridge.js` + 5 patches, 94 in all with the M5 `esc()` patch; see its README). Student app Syllabus wired in S1.

**Admin workspaces (2026-12-03, branch `feat/admin-workspaces`, uncommitted, decided by the user)**: every Admin the Principal adds gets a school tenant of their own (`schools.parent_school_id`, `school_open_admin_workspace()`), so each Admin starts empty and nothing is shared between Admins. This overrides the one-school-many-admins model; see `docs/decisions.md` "Admin workspaces". The Principal switches schools from Profile → Switch role. **Staff UI = design/school-app-v2.html (2026-12-03, uncommitted; previous state tagged `before-v2-switch`)**: `apps/staff-web` builds from `design/school-app-v2.html` (the final approved UI) and serves it unchanged, wired to the API through `src/bridge.js` and build-time patches (see its README); `proof/run.mjs` compares every screen with the design. `apps/school-app` is now only a WebView of that page (the React Native UI was deleted) and keeps the session in secure storage. Do not redesign or rebuild the UI. **Design changes (decided by the user 2026-12-09):** `design/school-app-v2.html` may be changed only for a feature the user approved, in the design's own style, with screenshots sent to the user before wiring. API additions: staff gender, subjects (`staff_subjects`, RLS), class-teacher section, issuer-chosen temporary passwords; demo seed never lowers username counters. **Approvals engine (2026-12-03, branch `feat/approvals`, uncommitted)**: `approval_requests` + `/approvals` endpoints, VP or Principal decide (VP requests: Principal only; Principal applies directly), first decision wins, staff and student additions created on approval; the staff app reads and decides through the API (`docs/api/3b-approvals.md`). **Slice 3 rest finished (2026-12-04, branch `feat/slice3-rest` from `feat/approvals`, not pushed)**: teacher assignments (`teacher_assignments`, changes through `teacher_assignment_change` approvals), per-member permission grants (`user_permission_grants`, `permissions.grant`, `inventory.manage`), temporary passwords expire after 7 days (`docs/api/3c-assignments-grants.md`). Not yet built: setup wizard writes, modules of later slices. **Staff app build done (2026-12-02)** on local branch `feat/staff-app-full` (from `feat/school-app-foundation`), **not committed**: phase A roadmap (`docs/ROADMAP.md` + PDF); phase B backend **slice 3A** (school usernames `SCH0001TS0001`, temporary passwords, academic setup, staff, designations, students, enrollments, `GET /staff-directory`, allow-listed CORS; `docs/api/3a-accounts-setup-people.md`, decisions "Staff app and slice 3A"); phase C full five-role staff app in `apps/school-app` (real API for sign-in, setup, staff, students; on-device data service for modules whose slice is not built; see its README). Never commit or push without the user's explicit permission. Phase 2 Slice 1 (identity tables RLS) is merged into `main` (with slices 1, 2A and 2B). Phase 0 audit done (2026-11-18). V1.2 scope decisions (2026-11-18, `docs/decisions.md` "V1.2 scope decisions") and the open-decision resolutions M1-D1 (same day) are applied to the draft schema and its documents on branch `docs/v1.2-scope-update` (docs only). V1.2 overrides V1.1 and the rules below where they conflict (parent linking by link code, student messaging in with database-enforced senders, IT Staff / discipline / documents / fees out, school-configured designations that never grant permissions, explicit per-member permission grants, direct Admin attendance correction, seven approval types). Final decisions C1-C4 and M5 approved 2026-11-18 (seven approval types; 403 for ungranted senders; admitted students without enrollment see profile and school-wide messages only; Super Admin-only exceptional erasure; one-academic-year retention). Phase 2 is authorized slice by slice. Plan first and get approval before coding.

Slices (V1.2 order): Step 1 tenancy core (done) · 2A credentials/sessions/audit/error shape (done) · 2B principal OTP + verification requests + verifier approval (done) · 3 school setup (academic years, classes, sections, subjects, staff, staff designations, per-member permission grants, usernames, temp credentials, approvals engine with seven types (academic year: Principal only); refuse OTP login for username accounts) · 4 students (admission number required, admitted → active lifecycle), enrollments, guardians, parent link codes (Principal and Admin issue) · 5 attendance (bulk, idempotent, monthly partitions), notices, one-way student messaging (DB-enforced senders, section grants, unread badge, retention), notifications via outbox + BullMQ worker + push tokens · 6 homework, non-teaching (no fees, no documents in V1) · 7 timetable, substitutions (Admin and VP), exams, marks entry, results · 8 hardening.

Workflow per slice: new branch `feat/<slice>` from an up-to-date `main` → short plan + design doubts, wait for approval → build (migrations, RLS, permissions seeded by migration, endpoints, DTOs, pagination, errors, audit, OpenAPI) → unit + integration tests (isolation suite must cover new routes/tables) → seed script updated → format/lint/typecheck/test/build green → update this marker, `docs/decisions.md`, `docs/api/<slice>.md` (PowerShell `Invoke-RestMethod` examples) → small commits → progress report, then stop.

Frontend: `apps/school-app` (staff Expo app) foundation started on branch `feat/school-app-foundation` (mock data, permission-driven modules; rules and open questions in `apps/school-app/README.md`). Screens for a module are wired to the API only after its backend slice is merged.

Dev database: Supabase (2026-12-03, `docs/local-setup.md` "Dev database on Supabase"); integration tests still use Docker. Supabase staging and production remain on hold (9 open questions from the hosting plan).

Update this marker when a step starts or finishes.

## Tests (apps/api)

- `*.spec.ts`: unit tests (`pnpm --filter api run test`).
- `*.int-spec.ts`: integration tests against the local Docker database, `school_erp_test` only (`pnpm --filter api run test:int`). They connect only through `TEST_DATABASE_URL` / `TEST_MIGRATION_DATABASE_URL` (`test/support/test-db-url.ts`), never `DATABASE_URL`, and refuse to start on a Supabase host or any other database. Never weaken that check. The test database is migrated automatically first. CI runs them in the `db-test` job against the same Docker Compose database.
- Schema changes: edit `prisma/schema.prisma`, then `pnpm --filter api exec prisma migrate dev --create-only --name <name>`, append any RLS SQL, then `pnpm --filter api run db:migrate` and `pnpm --filter api run db:generate` (Prisma 7 does not regenerate the client on migrate).
- Migrations grant and revoke on the roles `school_erp_app` and `school_erp_auth_lookup` by name; every environment must use those names (the Docker init script creates them).
- If `prisma migrate dev` stops with "non-interactive", generate the SQL with `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script -o prisma/migrations/<timestamp>_<name>/migration.sql`, then `prisma migrate deploy`.
- Tests get real access tokens from `bearer(app, userId)` in `test/support/test-app.ts`, each on a real session (every request checks its session is live, so the user must exist first); there is no identity stub. Tests never truncate `permissions` / `role_permissions`.
- Demo data: `pnpm --filter api run seed` (idempotent; extend `src/seed/demo-data.ts` with each slice).

## How we work

- One feature at a time, small PRs, each with tests. Read the relevant design section before starting.
- The developer is on Windows. Every command shown or run is **PowerShell** (no `&&`, no bash syntax).
- Do not assume answers to open decisions (design section 16). Ask.
- Conventional Commits, short-lived branches from `main`, squash merge (see `docs/workflow.md`).

## Architecture (design sections 2, 8)

- **Modular monolith**: one NestJS API plus one worker, same codebase, different entrypoints. No microservices.
- **Modules own their tables.** No module reads or writes another module's tables. Modules: `auth`, `tenancy`, `users`, `platform`, `academics`, `staff`, `students`, `guardians`, `attendance`, `timetable`, `exams`, `homework`, `approvals`, `notices`, `messaging` (one-way student messaging only), `notifications`, `non_teaching`, `files`, `audit`. No `fees`, `documents`, `discipline` or IT-staff module in V1.
- **Cross-module calls** go through exported service interfaces, or domain events via the **outbox** (`outbox_events` written in the same transaction as the data change, then relayed to the queue). No shared repositories.
- MVP queue: BullMQ on Redis. All jobs are idempotent, with retry and dead-letter handling.

## Multi-tenancy (design section 3), never break these

- Shared database, shared schema. **`school_id` (UUID) on every tenant table.** `schools` has a `shard_key` column from day one.
- **Routes**: every tenant route is `/v1/schools/:schoolId/...`. A guard checks that the caller has an **active membership** in that school and the **required permission**.
- In code: tenant controllers use `@SchoolController('<path>')` (never plain `@Controller`), every route has `@RequirePermission('<key>')` (the guard returns 403 without it), and handlers get the checked school from `@CurrentTenant()`. Permission keys live in `apps/api/src/tenancy/permissions.ts`; the `permissions` / `role_permissions` rows are reference data seeded by migrations (fixed UUIDv7 ids). A new key needs both, and a test checks they agree. Tests never truncate these tables.
- Guard responses: 401 not signed in · 400 school id in body · 404 not an active member (or unknown school) · 403 member without the permission.
- **Never take `school_id` from a request body** (or query). It comes only from the `:schoolId` path param, after the guard has checked it.
- **RLS on every tenant table**: `school_id = current_setting('app.school_id')::uuid`.
- Each request runs in a transaction that sets the tenant with `set_config('app.school_id', <id>, true)` (**transaction-local**). Never use `SET` without `LOCAL` and never set session-level settings, because they leak across pooled connections (PgBouncer transaction mode).
- The app connects as a **non-owner role without `BYPASSRLS`**. Migrations run as a separate owner role.
- Platform staff (verifiers, support) use a separate role and path, and every access is audit-logged.
- All tenant DB work goes through `withSchoolContext()` (or `withUserContext()` for "my own rows", `withPlatformContext()` for the platform path) in `apps/api/src/database/school-context.ts`. Do not call `set_config` anywhere else.
- SQL helper functions used by RLS policies must schema-qualify every name (`public.…`, `pg_catalog.…`): pre-login SECURITY DEFINER functions run with `search_path = pg_catalog` and still evaluate those policies.
- A new table with `school_id` must enable RLS in the same migration (hand-written SQL appended to the Prisma migration). `test/isolation.int-spec.ts` fails if RLS is missing, and also requires fixture rows for every RLS table in that file.
- **Global identity tables (`users`, `credentials`, `sessions`) are never writable from a school context.** Their write policies require `app.user_id` and an unset `app.school_id` (`withUserContext`); the app role has no DELETE on them and may UPDATE only non-identity `users` columns. Changing phone, email, username, status or another user's password needs a narrow, audited path built with its feature. `test/users-rls-security.int-spec.ts` guards this.
- Policies use the SQL helpers `current_school_id()` and `current_app_user_id()`.
- RLS policies read the setting as `nullif(current_setting('app.school_id', true), '')::uuid`, so a query with no tenant set returns zero rows.
- A cross-school request returns **404** (never reveal that another school exists).
- Cache keys for tenant data always include the school id.
- **Isolation test suite** (`apps/api/test/isolation.int-spec.ts`): two schools; it discovers every served route and every RLS table on its own. Every school route must return 401 signed out, 404 across schools, and work for an all-roles member of its own school. Any route outside `/v1/schools/:schoolId` must be on its `NON_SCHOOL_ROUTES` allowlist, marked `public` or `authenticated` (authenticated ones must 401 signed out; public ones must not reveal whether an account exists, tested per route). Adding one is a security decision. Never weaken this file to make a new route pass.
- Signed-in routes outside schools use `@UseGuards(AuthenticatedGuard)` and `@CurrentIdentity()`.

## Identity and authorization (design section 4)

- `users` are global (one person, one account). Access comes from `school_memberships(user_id, school_id, role, status)`.
- Roles: principal, school_admin, vice_principal, teacher, non_teaching_staff, student, parent. `office_clerk`, `accountant`, `other_staff` remain in the live enum only until the V1.2 contract migration and get no grants. Non-teaching job titles are school-configured designations (`staff_designations`) and never grant permissions. There is no IT Staff role.
- **Guards check permissions, never role names.** Permissions come from a `role -> permission` table (seeded defaults, per-school overrides later).
- Passwords use argon2id. Access JWT lasts 15 min and is accepted only while its session is live and its user active (`auth_session_active()`, one lookup per request). Refresh tokens rotate and are stored hashed in `sessions`, with reuse detection. OTP only for registration, recovery and step-up.
- Generic error messages (no account enumeration). Rate limits per IP, phone and account.
- **Own auth** behind `AuthProvider` (`apps/api/src/auth/`). The access JWT carries only `sub` and `sid`; HS256, issuer and audience are pinned. Never put roles or permissions in tokens.
- **OTP (interim fixed provider).** Principal OTP login is built (slice 2B) with `OTP_PROVIDER=fixed`: every code is `OTP_FIXED_CODE` (default `999999` locally and in tests) and nothing is sent. Challenges, expiry, attempts and rate limits are real (`otp_challenges`, reached only through the `auth_otp_*` SECURITY DEFINER functions; HMAC with `OTP_HASH_SECRET`). `APP_ENV` and `OTP_PROVIDER` are required (no defaults); `fixed` is allowed only when `APP_ENV` is `development` or `test`, otherwise the API refuses to start. Never log the code. A real SMS provider (`OTP_PROVIDER=sms`) is a production blocker. Step-up still calls `StepUpProvider`, whose default answers 501 `not_enabled`.
- Platform staff (Super Admin, Verifier) live in `platform_staff`. Their routes use `@PlatformController('<path>')` (mounts `/v1/platform/...`, `PlatformGuard`: 401 / 403, every call audited) and `withPlatformContext()`. Platform RLS policies read `current_platform_role()`.
- Pre-login lookups go only through the `auth_find_*` SECURITY DEFINER functions (see the auth migration for the rules they follow).

## Data rules (design sections 6, 12)

- **Primary keys are UUIDv7**, generated in the app (PostgreSQL 17 has no native `uuidv7()`).
- Every tenant table has `school_id`, `created_at`, `updated_at` and `created_by`. Add soft delete (`deleted_at`) only where history matters.
- **Money is integer paise.** Never floats or decimals in JS. Invoices and receipts are immutable once issued; corrections are credit notes or adjustments.
- Student history goes through `enrollments`. Promotion creates a new row and never edits the old one.
- School-specific student fields go in a `custom_fields` JSONB column plus a per-school definition table. No per-school schema changes.
- Collect only what a feature needs. Encrypt sensitive columns.
- **Migrations are expand-then-contract.** Every deploy must be backward compatible and safe to roll back. Never rename or drop a column in the same release that stops using it.

## API rules (design section 7)

- REST, `/v1` prefix, OpenAPI generated from NestJS (Swagger UI at `/docs` in development). DTO validation on every input. One consistent error shape that includes a request id.
- Errors: `{ "error": { code, message, requestId, details? } }` via `ApiExceptionFilter`. Throw `ApiException(status, code, message)` for errors the client should see; anything else gets a generic message. Every response has `X-Request-Id`.
- **Never** let passwords, tokens or `Authorization` headers reach logs, error responses or audit metadata (a test checks this).
- Sensitive actions call `AuditService.record()` (append-only `audit_logs`).
- Cursor pagination, plus a whitelist for server-side sorting.
- `Idempotency-Key` header on bulk attendance, payments and any mobile write that may be retried.
- Exports and reports run as async jobs, downloaded through signed URLs. Breaking changes go to `/v2`.

## Security and ops (design sections 9, 11, 12)

- Authorization lives only in the backend. No privileged keys in clients. Secrets go in environment stores, never in git.
- `audit_logs` is append-only and kept separate: logins, role changes, approvals, parent links, exports, fee changes, platform-staff access.
- Structured JSON logs with request id, user id and school id. **No personal data in logs.**
- Files go to object storage under `school_id/...` keys, uploaded through presigned URLs, in private buckets.

## Build order (design section 15)

1. **Tenancy core**: schools, users, memberships, permissions, RLS, isolation test suite. Done.
2. Auth and sessions, OTP, principal registration and verification. Done (2A, 2B).
3. School setup: sessions, classes, sections, subjects, staff.
4. Students, enrollments, guardian linking.
5. Attendance, notices, push notifications.
6. Homework (completion only). Fees are out of V1 (V1.2).
7. Hardening: audit, load test, backup restore test, security review.

## Open decisions (design section 16), do not decide alone

DB hosting (Supabase chosen in principle; setup on hold) · SMS/email provider · payment gateway · DPDP legal review (includes plain-text phone/email and audit retention). Auth is decided: own auth.
