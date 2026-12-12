# Play Store release: handoff for Claude Code (2026-12-11)

Context from a Claude chat session. Read this first, then CLAUDE.md. Goal: submit both apps to
Google Play (organization account, so no 14-day closed test). Nothing below is committed. All of it
sits in the working tree on branch `feat/staff-pending-login`, next to the user's own unfinished
work on that branch (approvals.service.ts, me.controller.ts, staff.service.ts, tenancy.service.ts,
their tests, staff-web bridge.js). Do not mix the two when committing: ask the user how to split.

Full guide (policy checklist, Data safety answers, Families policy, listing text):
https://claude.ai/artifact/SkTnixtQK6JNeydcFxKPHx

## Decisions the user made

- Play developer account: **organization**.
- Demo users go into a **new separate school** ("Play Store Demo School").
- Principal demo mobile **+91 9146324098**, OTP **123456**. Every other demo password **Demo@12345**.
- **The Principal signs in with mobile + OTP only** (user's final decision 2026-12-12): no password,
  no email sign-in, no password reset. The demo Principal has no password and no email.
- Student App users include **children under 13**, so the Families policy applies.
- Company name / address / contact email: **placeholders for now**, user fills them later.
- Branding: School App = **"Schoolzza for School"**, black SZ logo; Student App =
  **"Schoolzza for Student"**, purple SZ logo (source: C:\Users\hp\Downloads\schoolzza\schoolzza).
- Builds: the user runs EAS builds himself (Claude could not reach expo.dev). Postponed to 2026-12-12.

## Files added or changed

| What                                                           | Files                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demo seed                                                      | `apps/api/src/seed/playstore-demo.ts`, `apps/api/src/seed/seed-playstore.ts`, `apps/api/package.json` (script `seed:playstore`)                                                                                                                                                                                        |
| Legal pages (static, served by the Student web site on Render) | `apps/student-app/public/privacy-policy.html`, `terms.html`, `delete-account.html`                                                                                                                                                                                                                                     |
| Student App profile links (privacy, terms, delete account)     | `apps/student-app/src/config/legal.ts`, `src/features/profile/screens/ProfileScreen.tsx`, `packages/i18n/src/locales/{en,hi,mr}/profile.json` (`legal.*`)                                                                                                                                                              |
| School App (staff web) profile links                           | `apps/staff-web/src/patches.mjs`: `LEGAL_BASE`, `LEGAL_LINKS` and two new patches at the end. This changes the approved design (CLAUDE.md): the user has not seen it yet                                                                                                                                               |
| Student App gallery without storage permission                 | `apps/student-app/src/features/profile/profilePhoto.ts` (Android: system photo picker, no permission request)                                                                                                                                                                                                          |
| App config                                                     | both `app.json` (name, icon, adaptive icon, splash colour, `blockedPermissions`; image-picker `microphonePermission: false`), both `eas.json` (`production` profile: AAB, autoIncrement, remote app version; `submit` to internal track), `apps/school-app/app.config.js` (release builds drop `usesCleartextTraffic`) |
| Icons                                                          | `apps/school-app/assets/` (new folder), `apps/student-app/assets/icon.png`, `adaptive-icon.png`                                                                                                                                                                                                                        |
| Play listing art                                               | `docs/play-store/*-icon-512.png`, `*-feature-graphic-1024x500.png`                                                                                                                                                                                                                                                     |
| Scratch to delete                                              | `_to_delete/` at the repo root (Claude could not delete files)                                                                                                                                                                                                                                                         |

Checked: `tsc --noEmit` passes for apps/api and apps/student-app; staff-web `serve` and `csp`
tests pass and the patched page builds with both links. NOT run: the seed against the database (no
DB access from the chat), Student App jest tests, the full api test suites, an EAS build.

## Demo accounts (after `pnpm --filter api run seed:playstore`)

The school code `SCHxxxx` comes from `next_school_code()` and is printed by the seed.

| App     | Role                               | Sign-in                                      |
| ------- | ---------------------------------- | -------------------------------------------- |
| School  | Principal (Demo Principal)         | mobile 9146324098 + OTP 123456 (no password) |
| School  | Vice Principal                     | SCHxxxxVP0001                                |
| School  | Admin                              | SCHxxxxA0001                                 |
| School  | Teacher, class teacher 5 A         | SCHxxxxTS0001                                |
| School  | Teacher                            | SCHxxxxTS0002                                |
| School  | Non-teaching (Librarian)           | SCHxxxxNTS0001                               |
| Student | 10 students, Class 5 A, rolls 1-10 | SCHxxxxS0001 … SCHxxxxS0010                  |

The seed refuses to run if 9146324098 already belongs to another account.

Checked 2026-12-12 on a local Docker database (finding 21): the seed creates exactly these 16
accounts (school code `SCH0001` there; on Supabase it is the next free code).

**Play Console → App access** (paste, with the real school code and the password the seed printed):

> School App: sign in as Principal with mobile number 9146324098 and the one-time code 123456.
> The code is fixed only for this demo number (no SMS is sent); Principals have no password.
> Other roles sign in with a username and the password below: Vice Principal `SCHxxxxVP0001`,
> Admin `SCHxxxxA0001`, Teacher `SCHxxxxTS0001`, Non-teaching `SCHxxxxNTS0001`.
> Student App: `SCHxxxxS0001` with the password below.
> Please do not change the passwords; other reviewers use the same accounts.

Re-run `seed:playstore` before each submission (it is idempotent; it also removes any email or
password an older version of the seed gave the demo Principal). Do not lower the sign-in rate
limits. The fixed OTP works only for the number in `OTP_FIXED_PHONES` (finding 5).

## Store listing (findings 26, 19)

- Screenshots: take them only from the demo school in the live apps, and only of working screens.
  Good choices: Principal home, approvals, attendance, timetable, notices, Admin audit log, results;
  Student home, timetable, attendance, homework, results, syllabus, Maths quiz, notifications.
- Do not show or promise: Fees (the tab says details are not shared yet), Community groups, the
  other five puzzles, Tasks, Assets, Documents, Reports, performance screens or anything marked
  "Coming soon". Name them in the listing only once they work.
- Feature graphic: `docs/play-store/` has two different School App graphics,
  `school-app-feature-graphic-1024x500.png` (black, "for School") and
  `school-app-feature-graphic-1024x500-1.png` (purple, "School App for Principals & Staff"). They
  are not byte-identical; keep one and delete the other yourself (not deleted here).
- Region: the privacy policy no longer names a data-centre region. `render.yaml` sets
  `region: singapore` and the Supabase pooler host is `aws-0-ap-southeast-1` (Singapore), but
  check the dashboards before you add a region back: Render → each service → Settings → Region,
  and Supabase → Project Settings → General → Region. `docs/local-setup.md` recommends Mumbai
  (`ap-south-1`) for real school data; the shared project is in Singapore.
- Data safety (Student App): "Device or other IDs: collected (EAS Update install ID), App
  functionality, not shared (service provider)"; Advertising ID: No (`AD_ID` is blocked in
  `app.json`).

## Still to do / open questions

1. Run the seed on Supabase; paste the App access text above (real school code and password).
2. Fill placeholders in the three legal pages: [COMPANY LEGAL NAME], [REGISTERED ADDRESS],
   [CONTACT EMAIL], [NAME] (grievance officer), [CITY]. Must match the Play developer name.
3. Render API env: `OTP_PROVIDER=fixed`, `OTP_FIXED_CODE=123456`, `OTP_FIXED_PHONES=+919146324098`
   (only the demo number gets the fixed code; every other number gets 501 `not_enabled` until an SMS
   provider exists). `ALLOW_FIXED_OTP_ON_STAGING` is no longer read. Apply migrations
   `20261217100000_audit_read` and `20261218100000_account_deletion` on Supabase. Moving API + staff-web off the free plan is still open;
   both apps now retry once and show "Connecting to your school… this can take a minute".
   3a. Production stays the shared staging server (finding 29). Once a store build points at it,
   never run `reset:staging`; set `STORE_BUILD_LIVE=true` in your `.env` and on Render so it refuses.
4. Confirm the real URL of the Render student web site (assumed
   `https://school-erp-student-web.onrender.com` in `legal.ts` and `patches.mjs`).
5. **Open decision:** Student App feature flags `fees`, `puzzle`, `community`, `assignments` are ON
   and show mock data (`apps/student-app/src/config/features.ts`). Recommended OFF for the store
   build (children's app: fake fees and a chat screen are rejection risks). User has not decided.
6. User to review the School App profile links visually (design rule in CLAUDE.md).
7. Commit plan (separate from the user's own WIP), push, deploy, then
   `eas build -p android --profile production` in apps/school-app and apps/student-app
   (first run: let EAS generate the keystore), upload AABs to Internal testing, then Production.
8. Play Console forms: Data safety, content rating, target audience (5-17 for Student App),
   ads = none, advertising ID = no, privacy policy URL, account deletion URL.
