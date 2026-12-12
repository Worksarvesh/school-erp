# Prompt for Claude Code: resume pending work, then make both apps Play Store ready

You are the lead. Work in `C:\school-erp\school-erp` (Windows, PowerShell only, see CLAUDE.md).
Read `CLAUDE.md` and `docs/play-store/HANDOFF.md` before anything else. Run the work below with
subagents (Agent tool). Agents that change code each get their own git worktree and branch so they
never edit the same files at once. Never commit, push, deploy, delete data or run anything against
the Supabase/Render databases without asking me first, as CLAUDE.md says. Report to me after each
phase in short plain English (I read Hinglish too).

## Phase 0 (you, before any agent): find out where we are

My laptop shut down while you were working on a task in VS Code, so that run stopped halfway.

1. List recent Claude Code sessions for this folder (`/resume`) and read the last one, so you know
   exactly what that task was, what was finished and what was left.
2. `git status`, `git stash list`, `git worktree list`, `git log --oneline -15` on the current branch
   (`feat/staff-pending-login`). The uncommitted files there are a mix of two pieces of work:
   - **My pending task** (started in Claude Code before the shutdown): staff accounts issued when a
     teaching / non-teaching staff request is sent, as an invited membership that becomes active on
     approval (`apps/api/src/approvals/approvals.service.ts`, `auth/me.controller.ts`,
     `staff/staff.service.ts`, `tenancy/tenancy.service.ts`, `apps/api/test/admin-main-school.int-spec.ts`,
     `test/approvals.int-spec.ts`, `test/journeys/02-*.ts`, `test/journeys/09-*.ts`,
     `apps/staff-web/src/bridge.js`, part of `apps/staff-web/src/patches.mjs`).
   - **Play Store work from a Claude chat** (every file listed in `docs/play-store/HANDOFF.md`;
     `apps/staff-web/src/patches.mjs` holds both: the Play Store part is `LEGAL_BASE`, `LEGAL_LINKS`
     and the last two patches).
3. Save a safety copy before touching anything: `git stash push --include-untracked -m "safety-before-agents"`
   then `git stash apply` (keeps the files in place, and a copy in the stash).
4. Split the two pieces of work into two branches without losing a line:
   - `feat/staff-pending-login` keeps only my pending task.
   - new branch `release/play-store` from `main` gets only the Play Store files.
     Show me the plan (which file / hunk goes where) and wait for my OK before you split.

## Agent 1: finish my pending task (branch `feat/staff-pending-login`, own worktree)

- Use what Phase 0 found from the last session as the task definition. If anything is unclear,
  stop and ask me; do not guess.
- Finish it the way CLAUDE.md's "Workflow per slice" says: code, migrations with RLS if needed,
  unit + integration + journey tests (`pnpm --filter api run test`, `test:int`, `test:journeys`),
  staff-web tests, format/lint/typecheck/build green, update the CLAUDE.md marker and docs.
- Report: what was done before the shutdown, what you finished, test results, anything I must apply
  on Supabase.

## Agent 2: Play Store policy audit (read-only, runs in parallel with Agent 1)

Goal: find every reason Google could reject or suspend **Schoolzza for School**
(`com.schoolerp.school`, Expo WebView of apps/staff-web) and **Schoolzza for Student**
(`com.schoolerp.student`, Expo, used by children under 13: Families policy applies). Organization
developer account.

- Check the current Google Play policies on the web (Developer Program Policy, User Data, Data
  safety, Account deletion, Families / Designed for Families, Child Safety Standards, Photo and Video
  Permissions, Payments, Webview / minimum functionality, Misleading claims, Deceptive behaviour,
  Target API level, 16 KB page size, Broken functionality, Store listing and metadata, Content
  ratings, App access / login credentials for review).
- Audit the code of both apps and the API against each one: every screen, every feature flag in
  `apps/student-app/src/config/features.ts`, every screen that shows mock or sample data
  (`USE_MOCK_DATA_FOR_UNWIRED_SCREENS`), permissions in the built AndroidManifest
  (`npx expo prebuild --no-install` in a temp copy, or `expo config --type introspect`), SDKs that
  collect data, cleartext traffic, external links, chat/community features with children, fees /
  payment screens, sign-in and sign-up flows, account deletion path, privacy policy content versus
  what the code really collects, crash/ANR risks (API timeouts against Render cold starts).
- Output: `docs/play-store/AUDIT.md`, a table of findings (policy, app, file:line, risk high/medium/
  low, exact fix that **keeps the feature**). Do not change code.

## Agent 3: make both apps compliant (branch `release/play-store`, own worktree; starts after Agent 2, and after I approve the fix list)

Hard rule from me: **do not remove or hide any feature I added.** Every feature stays. Instead,
change what is needed so each feature passes the policies, front end and back end. Examples of the
kind of change I expect (Agent 2's audit decides the real list):

- Screens with mock/sample data (Fees, Puzzle, Community, Assignments, and any other): wire them to
  real API data, or make them work honestly with real empty states; never show fake people, fake
  payments, fake messages or fake numbers to a reviewer.
- Community / chat used by children: meet the Child Safety Standards and Families rules (only
  school members, school-controlled groups, report and block in the app, moderation by school
  staff, a published child-safety standards page and contact, no contact with strangers).
- Fees: if it shows or takes payments, follow the Payments policy (school fees are a real-world
  service, so no Google Play Billing, but no fake "Pay" buttons either); show real data or an honest
  state.
- Account deletion: a real in-app "Delete account" request flow (API endpoint + audit log + web page),
  not only a link, if the audit says it is needed.
- Anything else in AUDIT.md: permissions, privacy policy text matching the real data collected,
  Data safety answers, timeouts, offline and error states, accessibility of sign-in for reviewers.
  Follow CLAUDE.md for every backend change (RLS, permissions seeded by migration, isolation tests,
  approvals, audit). All tests green. Design changes to `design/school-app-v2.html` / staff-web only
  in the design's own style, and send me screenshots before wiring (CLAUDE.md rule).

## Agent 4: release pack and final check (after Agent 3)

- Run the full verification: all api tests, staff-web tests, student-app jest, typecheck, lint,
  both `app.config.js` with `EAS_BUILD_PROFILE=production`, and `expo config --type introspect` to
  print the final Android permissions and targetSdkVersion (must be API 36 or higher).
- Re-check every finding in AUDIT.md as closed, with proof (file, test or screenshot).
- Write `docs/play-store/CONSOLE.md`: exact text to paste into Play Console for both apps (app
  name, short and full description, App access instructions with the demo accounts from
  `pnpm --filter api run seed:playstore`, Data safety answers, content rating answers, target
  audience, ads = none, privacy policy URL, account deletion URL, contact details, release notes),
  and the step-by-step upload order (Internal testing → install from Play → test every demo role →
  Production).
- List what only I can do (Render settings, filling the company placeholders, building with
  `eas build -p android --profile production`, uploading).

## Rules for everyone

- Google never promises 0% rejection; our goal is to leave **no known reason** to reject. Say
  plainly if something cannot be made safe without my decision.
- Ask me before: commits, pushes, migrations on Supabase, design changes, anything that deletes.
- Keep every feature. If a policy truly cannot be met for a feature, stop and ask me with options.
