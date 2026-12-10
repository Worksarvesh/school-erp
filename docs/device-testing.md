# Device testing: both apps on Android phones, against staging on Render

You get the **School App** (staff, a WebView of staff-web) and the **Student App** as installable APKs that talk to a hosted API and a hosted staff-web over https. Real data lives in the **Supabase dev project**, the same database your laptop uses.

What runs where:

| Piece           | Where                                     | URL (placeholder until Render gives the real one) |
| --------------- | ----------------------------------------- | ------------------------------------------------- |
| API             | Render web service `school-erp-api`       | `https://school-erp-api.onrender.com`             |
| Staff web       | Render web service `school-erp-staff-web` | `https://school-erp-staff-web.onrender.com`       |
| Database        | Supabase dev project (Singapore)          | (your existing project)                           |
| School App APK  | EAS Build, profile `preview`              | opens the staff-web URL                           |
| Student App APK | EAS Build, profile `preview`              | calls the API URL                                 |

Settings and their reasons: `docs/environments.md`, "Staging on Render".

> **First request may take about 1 minute.** Render's free plan puts a service to sleep after 15 minutes without traffic. The first request after that waits while it starts (about a minute; both services may need to wake). On a phone that looks like a slow network or a spinner. Open the staff-web URL in the phone's browser first, wait for the sign-in page, then use the apps.

What staging does **not** have: OTP sign-in and Principal self-registration by phone (`OTP_PROVIDER=disabled`: there is no SMS yet, and the fixed code 999999 must never be on a public server). Everyone signs in with a password; the Principal with email and password.

All commands are PowerShell, from the repo folder unless a step says otherwise.

```powershell
cd C:\school-erp\school-erp
```

## How changes reach testers

| Change                                                                                            | What happens                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Merge to `main`                                                                                   | Render auto-deploys on every commit: api, staff-web, platform-web and student-web (the Student App on the web, `school-erp-student-web`).                                                                                       |
| Student App, JavaScript/asset-only change                                                         | After the merge: `eas update --branch preview --message "what changed"` (run in `apps/student-app`). Installed preview APKs pick it up on the next launch (they match by `runtimeVersion` = app version and channel `preview`). |
| Native dependency or `app.json` native change (new Expo module, permission, plugin, version bump) | A new APK: `eas build -p android --profile preview`. An update is ignored by APKs with a different app version.                                                                                                                 |
| Migration                                                                                         | Apply it on Supabase BEFORE merging a PR that needs it (the deploy never runs migrations; the new API would fail against the old schema).                                                                                       |

First time with EAS Update: `expo-updates` and `expo-image-picker`/`expo-file-system` are native, so one new APK build is needed once; the old APK cannot receive updates. After that, JS-only changes need only `eas update`.

The student web site needs its https origin in the API's `CORS_ORIGINS` (Render dashboard, comma-separated) once it is created.

## 1. New secrets for staging

Never reuse your local `.env` values. Make two 48-byte secrets (run the line twice, one value each):

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

- first value: `JWT_ACCESS_SECRET`
- second value: `OTP_HASH_SECRET`

And a demo password people can type on a phone (16 characters, at least the 10 the API requires):

```powershell
$b = New-Object byte[] 12; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b) -replace '[+/=]', 'x'
```

- this value: the new `SEED_DEMO_PASSWORD`

Keep them in your password manager, not in a file in the repo.

## 2. The seed password is shared with your laptop

Staging and your laptop use the **same** Supabase dev database. The seed (step 5) sets every demo user's password to `SEED_DEMO_PASSWORD`, so the new value also becomes the Principal's password for local development.

Put the same value in your local `.env` now:

```
SEED_DEMO_PASSWORD=<the value from step 1>
```

The same goes for anything you create while testing (staff, students, approvals): it is in your dev data too.

## 3. Push the branch (you)

Render and EAS build from GitHub and from your working copy. This branch was not pushed for you:

```powershell
git push -u origin chore/device-testing
```

## 4. Migrations on Supabase (you; the deploy never runs them)

Uses `MIGRATION_DATABASE_URL` (owner role, session pooler) from your local `.env`, with the CA cert you already use.

```powershell
pnpm --filter api exec prisma migrate status
```

```powershell
pnpm --filter api exec prisma migrate deploy
```

`migrate status` lists what is pending (this branch adds at least `20261211100000_student_guardian_relation`). Run `migrate deploy` only when the list is what you expect. Never `migrate dev` against Supabase.

**Phase 2 (`20261213100000_setup_approvals_workspace_leaders`): apply it together with the Phase 2 code, in this order, with nothing in between.**

1. Push the branch (step 3) and let Render build, but keep the old API serving until step 3 here.
2. `migrate deploy` (above).
3. Redeploy the API on Render with the Phase 2 code.

Why together: the migration removes `academics.manage` from the Admin role and adds `academics.request_change` and `syllabus.edit`. With the migration but the old code, an Admin can no longer save setup at all; with the new code but no migration, an Admin cannot send setup requests or edit syllabus drafts (the keys do not exist yet). A local API in watch mode against Supabase behaves the same until the migration is applied.

## 5. Seed the demo data

```powershell
pnpm --filter api run seed
```

It prints the demo sign-ins. The one you need: **Principal of Sunrise, `principal.sunrise@demo.school-erp.test`**, password = `SEED_DEMO_PASSWORD`.

## 6. Create the Render services

1. Sign in at https://dashboard.render.com and connect GitHub (once).
2. **New** → **Blueprint** → choose the `school-erp` repository and the branch `chore/device-testing`. Render reads `render.yaml` and shows two services, `school-erp-api` and `school-erp-staff-web`, plan Free, region Singapore.
3. Render asks for the values marked `sync: false`:

   | Service                | Variable            | Value                                                                                                                                                                        |
   | ---------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `school-erp-api`       | `DATABASE_URL`      | your local `DATABASE_URL` (Supabase **transaction** pooler, port 6543, app role) with the end replaced by `?sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt` |
   | `school-erp-api`       | `CORS_ORIGINS`      | `https://school-erp-staff-web.onrender.com`                                                                                                                                  |
   | `school-erp-api`       | `JWT_ACCESS_SECRET` | first secret from step 1                                                                                                                                                     |
   | `school-erp-api`       | `OTP_HASH_SECRET`   | second secret from step 1                                                                                                                                                    |
   | `school-erp-staff-web` | `API_URL`           | `https://school-erp-api.onrender.com`                                                                                                                                        |

   `DATABASE_URL` shape (one line):

   ```
   postgresql://school_erp_app.<project-ref>:<app-role-password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt
   ```

   Keep any other parameters your local URL already has. Never `sslmode=no-verify` or anything that turns certificate checks off.

4. **Apply**. Render creates both services and builds them (a few minutes).
5. Note the URLs Render shows. If a name was taken, Render adds a suffix (for example `school-erp-api-x7k2.onrender.com`). Then use the real URLs everywhere instead of the placeholders:
   - Render: `API_URL` (staff-web) and `CORS_ORIGINS` (API), then **Manual Deploy** each.
   - `apps/student-app/eas.json` (`EXPO_PUBLIC_API_URL`) and `apps/school-app/eas.json` (`EXPO_PUBLIC_STAFF_WEB_URL`), and the `$env:` lines in step 10.

Auto-deploy is off (`autoDeployTrigger: off`): after a new push, deploy with **Manual Deploy** → **Deploy latest commit** on each service.

## 7. Check the deploy

In the API service's **Logs**, the startup line must be exactly:

```
[Startup] APP_ENV=staging OTP_PROVIDER=disabled swagger=off trustProxy=1
```

Then from your PC (the first call may take about a minute, see the note at the top):

```powershell
$api = "https://school-erp-api.onrender.com"
$web = "https://school-erp-staff-web.onrender.com"
```

```powershell
Invoke-RestMethod "$api/v1"
```

Expected: `Hello World!`

```powershell
Invoke-RestMethod "$web/v1/auth/options"
```

Expected: `otp: False` (staff-web reaches the API over https).

```powershell
try { Invoke-WebRequest "$api/docs" -UseBasicParsing | Out-Null; "Swagger is ON: stop and check APP_ENV" } catch { "Swagger off: " + $_.Exception.Response.StatusCode.value__ }
```

Expected: `Swagger off: 404`

```powershell
try { Invoke-RestMethod -Method Post "$api/v1/auth/otp/request" -ContentType "application/json" -Body '{"phone":"+919876543210"}' } catch { $_.ErrorDetails.Message }
```

Expected: `not_enabled` (no OTP on staging).

```powershell
$pw = Read-Host "SEED_DEMO_PASSWORD"
$s = Invoke-RestMethod -Method Post "$api/v1/auth/login" -ContentType "application/json" -Body (@{ identifier = "principal.sunrise@demo.school-erp.test"; password = $pw } | ConvertTo-Json)
$s.user.fullName
```

Expected: `Anita Sharma` (the API reaches Supabase over verified TLS). A "self-signed certificate in certificate chain" error means `sslrootcert` is missing from `DATABASE_URL`.

## 8. Staff web in a browser

Open the staff-web URL on your PC. **Principal** → the password screen (not the phone screen) → `principal.sunrise@demo.school-erp.test` and the seed password → the Principal's home.

## 9. Check the client IPs (once, after the first sign-ins)

Render does not document its proxy chain, so check what the API records. In the Supabase SQL Editor:

```sql
SELECT action, ip, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 10;
```

- Student App sign-ins should show the phone's public IP (the one https://ifconfig.me shows on that phone's network).
- Staff-web sign-ins show staff-web's address: expected (documented limit, `docs/environments.md`).
- If Student App sign-ins also show a Render or `10.x` address, tell me. Do not raise `TRUST_PROXY` on a guess: a higher value lets a client fake its IP.

## 10. Build the APKs with EAS

Once:

```powershell
npm install -g eas-cli
```

```powershell
eas login
```

**Student App**

```powershell
cd C:\school-erp\school-erp\apps\student-app
eas init
```

`eas init` creates the project on expo.dev. If it says it cannot write the project id (this app uses `app.config.js`), add it to `apps/student-app/app.json` under `"expo"` exactly as printed:

```json
"extra": { "eas": { "projectId": "<the id eas init printed>" } }
```

Commit that change (`git add apps/student-app/app.json; git commit -m "chore(student-app): EAS project id"`), then build. The URL is also set in the shell so the release check sees it however EAS evaluates the config:

```powershell
$env:EXPO_PUBLIC_API_URL = "https://school-erp-api.onrender.com"
eas build -p android --profile preview
```

**School App**

```powershell
cd C:\school-erp\school-erp\apps\school-app
eas init
```

(Same `projectId` step in `apps/school-app/app.json` if asked; commit it.)

```powershell
$env:EXPO_PUBLIC_STAFF_WEB_URL = "https://school-erp-staff-web.onrender.com"
eas build -p android --profile preview
```

- `Release build refused: ... must be an https:// address` means the URL is missing or http: set it as above.
- Free plan: builds wait in a low-priority queue (can be 90+ minutes at peak), 15 Android builds a month. Each build ends with a link to its page on expo.dev.

## 11. Install on the phones

1. On the phone, open the build page link (send it to yourself, or open https://expo.dev → your project → Builds) and tap **Install** / **Download**.
2. Android asks to allow installing apps from this browser: **Settings** → allow **Install unknown apps** for Chrome → back → **Install**.
3. If Play Protect warns about an unknown developer: **More details** → **Install anyway**.
4. A newer build of the same app installs over the old one. If Android refuses ("package conflicts"), uninstall the old app first.

## 12. Test matrix (3 phones)

Write down the usernames and temporary passwords each step shows (the apps also offer **Download credentials**). A temporary password works for 7 days and must be changed at the first sign-in.

| Phone   | App         | Who                       | Signs in with                                                                                           |
| ------- | ----------- | ------------------------- | ------------------------------------------------------------------------------------------------------- |
| Phone 1 | School App  | Principal, then Admin     | Principal: `principal.sunrise@demo.school-erp.test` + seed password; Admin: username from the Principal |
| Phone 2 | School App  | Teacher                   | username + temporary password from the Admin or Principal                                               |
| Phone 3 | Student App | Student A, then Student B | usernames + temporary passwords from the Admin or Principal                                             |

**Phone 1: Principal**

- [ ] **Principal** opens the email/password screen (no phone or OTP screen); wrong password shows "Username or password is incorrect."
- [ ] Home loads Sunrise's data (classes, staff, approvals).
- [ ] Add an Admin (Admin accounts); note the username and temporary password.
- [ ] Add a teacher; note the credentials for Phone 2.
- [ ] Admit two students (Student A, Student B) into a class section; note both credentials for Phone 3.
- [ ] Publish a syllabus for Student A's class and subject (so Phone 3 has one to show).
- [ ] Log out: back to the role screen; Android back does not reopen the app.

**Phone 1: Admin (same phone, after the Principal logged out)**

- [ ] Admin → username + temporary password → "Set your password" → the app opens.
- [ ] Data loads; an action that needs approval (for example a student admission) shows as pending.
- [ ] Log out, sign in as Principal, approve it, log out again.

**Phone 2: Teacher**

- [ ] Teaching Staff → username + temporary password → set a password → home.
- [ ] Classes, timetable and other screens load real data, not sample data.
- [ ] Close the app fully and reopen it: still signed in.
- [ ] Log out.

**Phone 3: Student A, then Student B (shared-phone check)**

- [ ] Splash → Go → Student sign-in → username + temporary password → "Set a new password" → profile prompt → Home.
- [ ] Home shows Student A's name and class; Profile shows the school, class and guardian; Syllabus shows the published chapters.
- [ ] Type something on the profile prompt (for example hobbies), then log out.
- [ ] Student B signs in on the **same phone**: gets the profile prompt too, and sees nothing of Student A's (name, profile, typed fields, syllabus).
- [ ] Student A signs in again: no profile prompt this time (seen once on this phone).
- [ ] A staff username (the teacher's) in the Student App: "This app is for students", and nothing is stored.

**Every phone**

- [ ] Data loads after a cold start (first request up to about a minute; see the note at the top).
- [ ] Language: switch to हिंदी, then मराठी, then English; the screens follow, and the choice survives an app restart.
- [ ] Offline: airplane mode, then refresh or open a screen: a clear "can't reach the server" message, no crash. Turn it off: works again without signing in again.
- [ ] Slow network: Settings → Network → preferred type 3G/2G (or a weak spot): screens show loading, then data; no double submissions when tapping Save twice.
- [ ] Log out ends the session: signing in again is required.

Record each failure with the phone, the app, the step, and a screenshot.

## Troubleshooting

| What you see                                               | Likely cause and fix                                                                                             |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Spinner for about a minute, then it works                  | Free-plan cold start. Expected.                                                                                  |
| `api_unreachable` / "The server can't be reached"          | API asleep or down: open `$api/v1` and wait; check `API_URL` on staff-web and the API logs.                      |
| Render log: `self-signed certificate in certificate chain` | `DATABASE_URL` lacks `sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt`.                          |
| Render log: `OTP_PROVIDER=...` or `APP_ENV must be set`    | A `render.yaml` value was changed in the dashboard; restore `APP_ENV=staging`, `OTP_PROVIDER=disabled`.          |
| Principal sees the phone screen                            | staff-web could not read `/v1/auth/options` (API asleep): reload the page after the API answers.                 |
| School App opens the browser instead of the app            | `EXPO_PUBLIC_STAFF_WEB_URL` in the APK differs from the staff-web URL (exact origin): rebuild with the real URL. |
| Student App: "Could not reach the school server"           | `EXPO_PUBLIC_API_URL` in the APK is wrong or the API is asleep.                                                  |
