# staff-web

The staff app for the five school roles (Principal, Vice Principal, Admin, Teaching staff, Non-teaching staff). It is the approved HTML prototype in `school prototype/`, served unchanged, with its data and actions wired to the API.

## Run (PowerShell)

```powershell
pnpm --filter api run start:dev      # API on http://localhost:3000
pnpm --filter staff-web run start    # build, then serve on http://localhost:5180
```

Role pages: `/principal/principal.html`, `/vice-principal/vice-principal.html`, `/admin/admin.html`, `/teaching-staff/teaching-staff.html`, `/non-teaching-staff/non-teaching-staff.html`. The server forwards `/v1/*` to the API (`API_URL`, default `http://localhost:3000`; `PORT`, default 5180), so the browser talks to one origin.

Demo sign-in (after `pnpm --filter api run seed`): `SCH0001A0001`, `SCH0001VP0001`, `SCH0001TS0001`, `SCH0001NTS0001` with `SEED_DEMO_PASSWORD`. Principal: mobile `9000010101`, OTP `999999` (local fixed OTP provider).

## How it works

- `scripts/build.mjs` copies each role page from `school prototype/` into `dist/` and never changes the source files. It adds `shared/bridge.js` before the role script and applies `src/patches.mjs`.
- `src/patches.mjs` holds exact-match patches. Each one either hands an action to the bridge or removes a hint that is only true in the clickable prototype. If the number of matches is wrong, the build stops, so a prototype update can't silently break the wiring. No patch changes layout or styles.
- `src/bridge.js` handles everything that talks to the API:
  - sign-in, sessions and token refresh;
  - loading the school's data into the prototype's own variables;
  - writes for students, staff, Admin/VP accounts, passwords, deactivation and removal.
  
  The prototype keeps doing its own validation, loading states and screens. API errors appear in the prototype's error slots or toasts.

## On the API

Sign-in (username and principal OTP), principal registration, the school directory, academic setup data (read), students, teaching and non-teaching staff, designations, Admin/VP accounts, password reset, deactivation.

## Still prototype sample data

These have no backend slice yet, so the prototype's sample data stays: approvals (an add shows the prototype's "Request pending" screen, but the record is already created), attendance, notices, homework, timetable, exams and results, holidays, leave, tasks, assets, messages, fees and notifications. The setup wizard and setup change approvals don't write to the API yet. Each module is wired when its slice is merged.
