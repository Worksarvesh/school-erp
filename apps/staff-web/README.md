# staff-web

The staff app for the five school roles: Principal, Vice Principal, Admin, Teaching staff and Non-teaching staff. It is the approved design, `design/school-app-v2.html`, served unchanged, with its data and actions wired to the API. Phones show the same page through `apps/school-app` (a WebView).

## Run (PowerShell)

```powershell
pnpm --filter api run start:dev      # API on http://localhost:3000
pnpm --filter staff-web run start    # build, then serve on http://localhost:5180
```

Open http://localhost:5180/. Each role's sign-in has a direct link:

- `/principal`
- `/vice-principal`
- `/admin`
- `/teaching-staff`
- `/non-teaching-staff`

The server forwards `/v1/*` to the API, so the browser talks to one origin. Two environment variables set the addresses:

- `API_URL`: where the API runs (default `http://localhost:3000`);
- `PORT`: this server's port (default 5180).

Demo sign-in, after `pnpm --filter api run seed`: Principal, mobile `9000010101` and OTP `999999` (the local fixed OTP provider). The seed adds no Admin, Vice Principal, staff or students; the Principal adds them in the app, and each gets a username (`SCH0001A0001`, …) and a temporary password. For the Approval Center the seed also adds two sign-ins with no staff record, password `SEED_DEMO_PASSWORD`: `vp.sunrise@demo.school-erp.test` (Vice Principal) and `teacher.sunrise@demo.school-erp.test` (teacher), with five demo requests (`docs/api/3b-approvals.md`).

`proof:live` signs in as `SCH0001VP0001`, `SCH0001A0001`, `SCH0001TS0001` and `SCH0001NTS0001` with the password in `SEED_DEMO_PASSWORD`, so create those accounts first.

## How it works

- `scripts/build.mjs` reads `design/school-app-v2.html` and never changes it. It writes `dist/index.html`, which is the same page with `bridge.js` loaded before the design's scripts and the patches in `src/patches.mjs` applied.
- **Patches** are exact-match edits to the design's script. If a patch matches a different number of times than expected, the build stops, so a design update can't silently break the wiring. Each patch does one of two things:
  - hands an action to the bridge, falling back to the design's own code when the API is off;
  - removes a prototype-only hint, such as the fixed OTP or "any password works".

  No patch changes layout, styles or a screen's structure.

- **`src/bridge.js`** handles everything that talks to the API:
  - sign-in, sessions and token refresh;
  - loading the school's data into the design's own variables;
  - writes for students, staff, Admin and VP accounts, passwords, deactivation and removal.

  The design keeps its own validation, loading states and screens. API errors appear in the design's error slots and toasts.

- **Sessions:** in a browser, the session lasts for the tab. In the phone app the session survives closing the app. The page sends `{refresh token, role}` to the app, which keeps it in secure storage and restores it before the page loads.

## Proof (side by side with the design)

```powershell
pnpm --filter staff-web run build
pnpm --filter staff-web run serve:proof   # :5181, API-off build + the original design
pnpm --filter staff-web run proof:off     # every screen, every role, both themes: DOM + pixels
pnpm --filter staff-web run proof:live    # needs :5180 and the API: structure + text that differs
```

Results go to `proof/out/<off|live>/report.html`, which shows the screenshots side by side with diff images.

## Still the design's sample data

These modules have no backend yet, so they keep the design's sample data:

- approvals (an add shows "Request pending", but the record already exists)
- attendance, notices, homework and timetable
- exams and results
- holidays, leave, tasks and assets
- messages, fees and notifications

The setup wizard and setup-change approvals don't write to the API yet. Each module is wired when its backend slice is merged.
