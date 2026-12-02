# School App (staff)

Expo Router app for school staff: **Principal, Vice Principal, Admin, Teaching staff, Non-teaching staff**. Runs on Android, iOS and the web (Expo web). Built from the HTML prototype in `school prototype/` (same screens and design language), wired to the real API wherever a backend slice exists.

## Run it (Windows PowerShell, from the repo root)

One-time: the API needs an OTP hash secret in `.env` (at least 32 bytes):

```powershell
Add-Content .env "OTP_HASH_SECRET=$([Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48)))"
```

Database, migrations and demo data:

```powershell
docker compose up -d --wait
```

```powershell
pnpm --filter api exec prisma migrate deploy
```

```powershell
pnpm --filter api run seed
```

Start the API (leave this window open):

```powershell
pnpm --filter api run start:dev
```

In a second window, start the app (press `w` for the browser, `a` for Android, or scan the QR code with Expo Go):

```powershell
pnpm --filter school-app start
```

On a phone, set the API address first (your computer's LAN IP), for example `$env:EXPO_PUBLIC_API_URL = "http://192.168.1.10:3000"`. The API allows browser origins `http://localhost:8081` and `http://localhost:19006` in development (`CORS_ORIGINS` overrides).

## Demo sign-in (after `pnpm --filter api run seed`)

Password for every username account below = `SEED_DEMO_PASSWORD` from `.env`.

| Role                        | Sign in with                                                     | Demo person                                |
| --------------------------- | ---------------------------------------------------------------- | ------------------------------------------ |
| Principal                   | Mobile `9000010101`, then OTP `999999` (fixed local OTP, no SMS) | Anita Sharma                               |
| Admin                       | `SCH0001A0001`                                                   | Kavita Joshi                               |
| Vice Principal              | `SCH0001VP0001`                                                  | Meera Kulkarni                             |
| Teaching staff              | `SCH0001TS0001` (class teacher 8-B)                              | Rahul Deshmukh                             |
| Non-teaching staff          | `SCH0001NTS0001` (Lab assistant)                                 | Prakash Wagh                               |
| New principal (registering) | Any other mobile number + OTP `999999`                           | Registers a school; a verifier approves it |

Usernames are case-insensitive. Accounts created in the app get a 6-character temporary password, shown once; the first sign-in asks for a new password (10+ characters).

## What is real and what is on the device

| Uses the API (shared by everyone, permission-checked on the server)                                                                                                                                                                                     | On-device data service (for now)                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sign-in (username + password, principal OTP), temporary password change, principal registration and verification status, `/v1/me` permissions, academic setup, classes, sections, subjects, designations, staff, students, enrollments, password resets | Approvals, notices, student messages, attendance, staff check-in, timetable, exams and marks, homework, syllabus, lesson plans, leave, substitutions, tasks, assets and damage reports, holidays and calendar, fee structures, notifications, branding |

The on-device modules keep data per school on the device (browser storage on the web, files on phones). They point at real API records (sections, subjects, staff, students), and demo data is generated from them on first use, with dates relative to today. All roles signed in **on the same device or browser** see each other's changes (an Admin's request reaches the Principal); different devices do not share them until each module's API ships (`docs/ROADMAP.md`, section 5). **More › School branding › Reset on-device data** starts them again.

On the web, sign-in tokens are kept in memory only (nothing a script can read), so **reloading the page signs you out**. Phones keep tokens in the secure keychain.

## Folder structure

```
apps/school-app/
  app/                       Routes only (one line each): (auth)/ sign-in, (app)/(tabs)/ the tab screens,
                             (app)/… every detail screen
  src/
    ui/                      Design system: theme (5 schemes × light/dark, from the prototype CSS),
                             Text, Card, Row, StatTile, Button, Input, Select, DateField, Sheet, toast…
    shell/                   Screen (header + tabs page), useMe, useLookups, boot, shared sheets
    state/session.ts         Who is signed in, memberships per school and role, active membership
    core/
      api/                   HTTP client, types, services per API module, React Query hooks
      local/                 On-device data service: types, store (useDb/update), approval engine, seed
      navigation/workspace   Which five tabs a member sees (decided by permissions)
      permissions/           usePermission, <Can>, interim keys for modules without an API
      storage/kv.ts          Non-secret key-value storage (web localStorage, native files)
    features/<area>/         Screens: auth, home, people, setup, approvals, communication,
                             attendance, academics (timetable, exams, more), operations, more
```

## Rules (from CLAUDE.md)

1. **Permissions, never role names.** Tabs come from `workspaceOf(permissions)`; buttons from `usePermission('key')`. The only role → key mapping is `src/core/permissions/effective.ts`, for keys of modules whose API is not built yet. When a module's slice ships, delete its keys there.
2. **The API is the security.** Hiding a button is UX only; the API answers 401/403/404 itself.
3. **School id in the path only**, via `schoolPath()` / `school(schoolId)`; React Query keys start with the school id.
4. **No secrets or personal data in logs.** Temporary passwords are shown once in `CredentialsSheet` and never stored.
5. **Generic sign-in errors**: "Invalid username or password".
6. **Out of V1:** fees collection, documents, discipline, IT staff, staff-to-staff chat.

## Moving a module from the device to the API

1. Build the backend slice (table, RLS, permission key, routes, tests).
2. Add the routes to `src/core/api/services.ts` and hooks to `src/core/api/queries.ts`.
3. In the module's screens, replace `useDb(...)` / `update(...)` with the hooks and mutations. Shapes in `src/core/local/types.ts` were written to match the planned tables, so screens change little.
4. Remove the module's keys from `src/core/permissions/effective.ts` and its data from `src/core/local/seed.ts`.

## Checks

```powershell
pnpm --filter school-app typecheck
```

```powershell
pnpm exec eslint apps/school-app
```

```powershell
pnpm --filter school-app exec expo export --platform web
```

No unit test runner in this app yet (adding jest changes the lockfile and needs approval). The flows were checked end to end in headless Chrome against the real API (Admin, teacher first sign-in, Principal OTP and approvals, VP cover, non-teaching tasks, every More menu screen, dark mode).
