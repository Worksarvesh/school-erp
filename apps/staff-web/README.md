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

The server sets `X-Forwarded-For` to the address it saw and drops any `X-Forwarded-For`, `X-Real-IP` or `Forwarded` the client sent, so behind it the API may use `TRUST_PROXY=1` (one hop) and still see the real client IP.

Demo sign-in, after `pnpm --filter api run seed`: Principal, mobile `9000010101` and OTP `999999` (the local fixed OTP provider). The seed adds no Admin, Vice Principal, staff or students; the Principal adds them in the app, and each gets a username (`SCH0001A0001`, …) and a temporary password. For the Approval Center the seed also adds two sign-ins with no staff record, password `SEED_DEMO_PASSWORD`: `vp.sunrise@demo.school-erp.test` (Vice Principal) and `teacher.sunrise@demo.school-erp.test` (teacher), with five demo requests (`docs/api/3b-approvals.md`).

`proof:live` signs in as `SCH0001VP0001`, `SCH0001A0001`, `SCH0001TS0001` and `SCH0001NTS0001` with the password in `SEED_DEMO_PASSWORD`, so create those accounts first.

## How it works

- `scripts/build.mjs` reads `design/school-app-v2.html` and never changes it. It writes `dist/index.html`, which is the same page with `bridge.js` loaded before the design's scripts and the patches in `src/patches.mjs` applied.
- **Patches** are exact-match edits to the design's script. If a patch matches a different number of times than expected, the build stops, so a design update can't silently break the wiring. Each patch does one of two things:
  - hands an action to the bridge, falling back to the design's own code when the API is off;
  - removes a prototype-only hint, such as the fixed OTP or "any password works".

  No patch changes layout, styles or a screen's structure.

- **Escaping and CSP (security hardening M5):** `bridge.js` escapes `& < > " '` in every API string (`&` and `'` as `&#38;` and `&#39;`, which the patched `esc()` leaves alone) and turns them back into plain text in request bodies and toasts. The build also writes `dist/csp.txt`, a Content-Security-Policy that allows exactly the page's inline scripts (and those of the embedded timetable and class pages) by hash, with no `'unsafe-eval'`. `scripts/serve.mjs` sends it with the page, plus `nosniff`, `no-referrer`, `X-Frame-Options: DENY`, and HSTS over TLS (or `HSTS=1`). The design's inline event handlers need `script-src-attr 'unsafe-inline'`. The proof reports any CSP violation (`cspViolations`).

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

## Principal registration: school search (UDISE)

- **"Where is your school?":**
  - State and District come from `GET /v1/school-directory/states` and `.../districts`.
  - Taluka comes from the district's UDISE blocks (`.../districts/:district/blocks`).
  - Only State and District are required, because some schools have no block.
  - City and Village have no UDISE data, so they stay disabled with the design's own text.
- **"Select your school":**
  - Shows the first 50 schools of the place, filtered by block when a Taluka is chosen.
  - Typing 2 or more letters or digits (state and district are always chosen here) searches the API 300 ms after the last key. Shorter text shows the first page again. Case, dots and spaces inside a word are ignored, so "jd", "j.d" and "J.D." find the same schools.
  - There is no "load more".
  - The design's instant filter on the rows already shown still runs.
  - Errors, including `query_too_broad` and 429, appear as the design's toast.
  - In development (localhost or a LAN address), each request logs `[school-search] q=… took N ms` to the console.
- **"Continue" with a UDISE school** submits a verification request with its `udiseCode` and moves on to the design's "pending" screen. `409 already_registered` and `409 request_pending` show their own toast text. "List Your School" (a school that is not listed) still submits the typed details.

## School profile, mediums and syllabus

Wired to the API in `docs/api/school-syllabus.md` (the `BR.act1` handlers and five patches in `src/patches.mjs`):

- **School profile:**
  - Loaded from `GET /profile` and saved with `PUT /profile`.
  - Mediums are added and removed with `POST` and `DELETE /mediums`. A `409` shows the API's message as a toast.
- **Section medium:** saved with `PATCH /sections/:id {schoolMediumId}`. Sections with no medium show the design's warning.
- **Syllabus:**
  - The year's syllabi are listed with `GET /syllabi?academicYearId=`.
  - A syllabus's chapters load when its screen opens (`GET /syllabi/:id`).
  - Its first change creates it with `POST /syllabi`.
- **Suggested textbooks:** from `GET /syllabus-suggestions`. "Use this book" is `POST /syllabi/:id/import`.
- **Chapters:**
  - Add, edit and delete use the chapter endpoints.
  - A drag saves the order with `PUT /chapters/order`, and the old order comes back if the API refuses.
  - Deleting the last chapter of a published syllabus moves it to draft, as in the design.
- **Publish and Move to draft** use `POST /publish` and `POST /unpublish`.

Sections are not created through the API yet (the setup wizard is not wired), so a medium picked while adding a section stays on the page only. Set it again from the section's Medium row once the section exists in the API.

## Still the design's sample data

In the live app (`BR.live`) no screen shows the design's invented people or numbers any more. Screens with real data: Audit log (`/audit-logs?module=students`), Results (`/exams`), Attendance (students from `/attendance/daily-status`), profiles (signed-in user). Screens with no backend yet show a "Coming soon" card in the design's style (`lvHonest` and `BR.lv2` in `src/bridge.js`): tasks, assets, documents, reports, fees structure, exam timetable, promotion, syllabus, staff, class and student performance, lesson plans. Staff attendance shows "not recorded in the app yet". The API-off proof build still matches the design.

The setup wizard and setup-change approvals don't write to the API yet. Each module is wired when its backend slice is merged.
