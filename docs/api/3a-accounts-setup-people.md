# Slice 3A: school accounts, academic setup, staff and students

Endpoints added for the staff app (branch `feat/staff-app-full`), with PowerShell commands to try them by hand. Run them **one at a time, from the repo root**, in the same PowerShell window (later commands reuse variables). Works in Windows PowerShell 5.1 and PowerShell 7.

## Usernames and temporary passwords

| Rule               | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Format             | `SCH` + 4-digit school number + role code + 4-digit number, e.g. `SCH0001TS0001`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Role codes         | `S` student · `A` admin · `VP` vice principal · `TS` teaching staff · `NTS` non-teaching staff                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Numbering          | Per school and per role code, from 1. Allocated in the database with a row-locking upsert, so two Admins adding people at the same moment never get the same number                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Case               | Stored lower case (`sch0001ts0001`), shown in capitals. Sign-in ignores case                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Never changes      | A username stays the same after it is issued, even if the person's role changes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Temporary password | 6 random characters from 56 that cannot be confused when copied by hand (no `0 O 1 l I`), with at least one capital, one small letter and one digit and no character twice (generated with `crypto.randomInt`; a password the issuer types must be exactly 6 letters and digits with a capital, a small letter and a digit). Returned **once** in the create or reset response, stored only as an argon2id hash                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| First sign-in      | `POST /v1/auth/login` answers `mustChangePassword: true`, and the app asks for the person's own password (`POST /v1/me/password`). **Staff (Admin, VP, teaching, non-teaching) and students may skip it** (2026-12-12): school routes of a school where they are active staff or student and the other signed-in routes work until the temporary password expires (7 days, `GET /v1/me` `temporaryPasswordExpiresAt`); `POST /v1/me/password/skip` records the choice (audit `account.password_change_skipped`; 403 for anyone else or an expired password). After expiry every route except `GET /v1/me`, `POST /v1/me/password` and logout answers 403 `password_change_required`, and sign-in with that password fails. There is no self-service change of a password that is not temporary: the Principal (Admin, VP) or the Admin (teaching, non-teaching, students) resets it. The user's own password is 10-128 characters |
| OTP                | Username accounts have no phone, so OTP sign-in never reaches them                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

Accounts are created by the SECURITY DEFINER functions `school_issue_account()` and `school_reset_password()` (migration `20261202100000_accounts_setup_people`). They run inside the caller's school context and re-check the actor's permission in the database, because `users` and `credentials` are never writable from a school context.

## Permissions

| Key                        | Granted to                                         | Allows                                                                                                                 |
| -------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `academics.read`           | Principal, Admin, VP, teachers, non-teaching staff | Read years, timings, classes, sections, subjects                                                                       |
| `academics.manage`         | Principal                                          | Change them                                                                                                            |
| `academics.request_change` | Principal, Admin                                   | Ask for a change through approvals (since 2026-12-09 an Admin cannot write setup directly: `docs/api/3b-approvals.md`) |
| `staff.read`               | Principal, Admin, VP                               | Staff list and records, designations                                                                                   |
| `staff.manage`             | Principal, Admin                                   | Add and edit teaching and non-teaching staff, designations                                                             |
| `staff.leadership.manage`  | Principal                                          | Add, edit and reset **Admin and Vice Principal** accounts (checked on top of `staff.manage` / `credentials.reset`)     |
| `students.read`            | Principal, Admin, VP, teachers                     | Student list and records                                                                                               |
| `students.manage`          | Principal, Admin                                   | Admit, edit, enrol students                                                                                            |
| `credentials.reset`        | Principal, Admin                                   | Issue a new temporary password                                                                                         |

`GET /v1/me` now returns, per school, `permissions` (the keys that school's roles grant), plus `username` and `mustChangePassword`.

## Endpoints

All school routes are under `/v1/schools/:schoolId`.

| Method and path                                                 | Permission                                 | What it does                                                                                                                                                                                                                                        |
| --------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /v1/me/password`                                          | signed in                                  | Replaces a temporary password `{ currentPassword, newPassword }`. Otherwise `501 not_enabled` (needs step-up)                                                                                                                                       |
| `GET /setup-status`                                             | `academics.read`                           | `{ pending, academicYears, classes }`: `pending` (show the setup wizard) while the school has no academic year or no active class; the same for every member                                                                                        |
| `GET /academic-years`                                           | `academics.read`                           | All years, newest first                                                                                                                                                                                                                             |
| `POST /academic-years`                                          | `academics.manage`                         | `{ name, startsOn, endsOn, status? }`; `status: active` closes the active year                                                                                                                                                                      |
| `PATCH /academic-years/:yearId`                                 | `academics.manage`                         | Rename, change dates or status                                                                                                                                                                                                                      |
| `GET /academic-years/:yearId/timings`                           | `academics.read`                           | Working days and period grid (404 if not set)                                                                                                                                                                                                       |
| `PUT /academic-years/:yearId/timings`                           | `academics.manage`                         | `{ workingDays: [1..7], dayStart, dayEnd, periodMinutes, periodCount }`                                                                                                                                                                             |
| `GET /classes`                                                  | `academics.read`                           | Classes with `subjectCount`                                                                                                                                                                                                                         |
| `POST /classes`                                                 | `academics.manage`                         | `{ name, grade, displayOrder? }`                                                                                                                                                                                                                    |
| `POST /classes/bulk`                                            | `academics.manage`                         | Setup wizard: `{ academicYearId, classes: [{ name, grade }], sectionNames }`; skips what exists                                                                                                                                                     |
| `PATCH /classes/:classId`                                       | `academics.manage`                         | Rename, reorder, deactivate                                                                                                                                                                                                                         |
| `GET /classes/:classId/subjects`                                | `academics.read`                           | The class's subjects                                                                                                                                                                                                                                |
| `PUT /classes/:classId/subjects`                                | `academics.manage`                         | `{ subjectIds }` replaces the list                                                                                                                                                                                                                  |
| `GET /sections?academicYearId=&classId=`                        | `academics.read`                           | Sections with `className`, `grade`, `studentCount`                                                                                                                                                                                                  |
| `POST /sections`, `PATCH /sections/:sectionId`                  | `academics.manage`                         | Add or change a section                                                                                                                                                                                                                             |
| `GET /subjects`, `POST /subjects`, `PATCH /subjects/:subjectId` | read / manage                              | Subject catalogue (`code`: capitals, digits, dashes)                                                                                                                                                                                                |
| `GET /staff-designations`                                       | `staff.read`                               | Non-teaching job titles with `staffCount`                                                                                                                                                                                                           |
| `POST /staff-designations`, `PATCH …/:designationId`            | `staff.manage`                             | Add, rename, deactivate (never deleted)                                                                                                                                                                                                             |
| `GET /staff?staffType=&status=&q=&cursor=&limit=`               | `staff.read`                               | Cursor-paginated staff list, each with `username`                                                                                                                                                                                                   |
| `GET /staff-directory`                                          | `academics.read`                           | Names, type and designation of active staff (no contact details), for timetables and cover                                                                                                                                                          |
| `GET /staff/me`                                                 | `school.read`                              | `{ staff }`: the caller's own record (null for e.g. a Principal)                                                                                                                                                                                    |
| `GET /staff/:staffId`                                           | `staff.read`                               | One staff record                                                                                                                                                                                                                                    |
| `POST /staff`                                                   | `staff.manage` (+ leadership for Admin/VP) | `{ fullName, staffType, designationId?, mobile?, email?, joiningDate? }` → `{ staff, credentials, schoolId }`. An Admin joins this school (`schoolId` is this school; `409 main_school_only` inside an older Admin workspace; decisions 2026-12-09) |
| `PATCH /staff/:staffId`                                         | `staff.manage` (+ leadership)              | Edit; `status: inactive` suspends school access, `active` restores it                                                                                                                                                                               |
| `POST /staff/:staffId/reset-password`                           | `credentials.reset` (+ leadership)         | `{ reason? }` → `{ credentials }`                                                                                                                                                                                                                   |
| `GET /students?sectionId=&status=&q=&cursor=&limit=`            | `students.read`                            | Cursor-paginated, each with `username` and current `enrollment`                                                                                                                                                                                     |
| `GET /students/:studentId`                                      | `students.read`                            | One student                                                                                                                                                                                                                                         |
| `POST /students`                                                | `students.manage`                          | `{ fullName, admissionNumber, dateOfBirth?, gender?, guardianName?, guardianPhone?, guardianRelation?, address?, sectionId?, rollNumber? }` → `{ student, credentials }`                                                                            |
| `PATCH /students/:studentId`                                    | `students.manage`                          | Edit; `status: inactive / transferred` suspends access                                                                                                                                                                                              |
| `POST /students/:studentId/enrollment`                          | `students.manage`                          | `{ sectionId, rollNumber? }`: same year moves section; a new year closes the old enrollment                                                                                                                                                         |
| `POST /students/:studentId/reset-password`                      | `credentials.reset`                        | `{ reason? }` → `{ credentials }`                                                                                                                                                                                                                   |

Errors use the usual shape. New codes: `conflict` (409: duplicate name, code, admission number or roll number), `invalid_reference` / `invalid_section` / `invalid_designation` (400), `designation_required` / `designation_not_allowed` (400), `periods_do_not_fit` (400), `wrong_password` (400), `forbidden` (403: Admin acting on Admin/VP accounts).

## Browser access (CORS)

`main.ts` allows only listed browser origins: `CORS_ORIGINS` (comma separated), or in development the Expo web dev server (`http://localhost:8081`, `http://localhost:19006`). Tokens travel in the `Authorization` header, never cookies, so credentials stay off. Native apps do not need CORS.

## Try it

Start the database, migrate, seed and start the API (see `docs/local-setup.md`):

```powershell
docker compose up -d --wait
```

```powershell
pnpm --filter api exec prisma migrate deploy
```

```powershell
pnpm --filter api run seed
```

```powershell
pnpm --filter api run start:dev
```

In a second window, sign in as the demo Principal (password = `SEED_DEMO_PASSWORD` from `.env`; the seed adds no Admin, staff or students):

```powershell
$pw = (Get-Content .env | Where-Object { $_ -like 'SEED_DEMO_PASSWORD=*' }) -replace '^SEED_DEMO_PASSWORD=', ''
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/v1/auth/login -ContentType 'application/json' -Body (@{ identifier = 'principal.sunrise@demo.school-erp.test'; password = $pw } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.accessToken)" }
$me = Invoke-RestMethod -Uri http://localhost:3000/v1/me -Headers $h
$school = "http://localhost:3000/v1/schools/$($me.schools[0].schoolId)"
$me.schools[0].permissions
```

See the setup:

```powershell
Invoke-RestMethod -Uri "$school/academic-years" -Headers $h | Select-Object -ExpandProperty items
```

```powershell
Invoke-RestMethod -Uri "$school/sections" -Headers $h | Select-Object -ExpandProperty items | Format-Table className, name, studentCount
```

Add a teacher (note the credentials: they are shown only once):

```powershell
$t = Invoke-RestMethod -Method Post -Uri "$school/staff" -Headers $h -ContentType 'application/json' -Body (@{ fullName = 'Test Teacher'; staffType = 'teaching'; mobile = '9876500099' } | ConvertTo-Json)
$t.credentials
```

Sign in as the new teacher and replace the temporary password:

```powershell
$first = Invoke-RestMethod -Method Post -Uri http://localhost:3000/v1/auth/login -ContentType 'application/json' -Body (@{ identifier = $t.credentials.username; password = $t.credentials.temporaryPassword } | ConvertTo-Json)
$first.mustChangePassword
Invoke-RestMethod -Method Post -Uri http://localhost:3000/v1/me/password -Headers @{ Authorization = "Bearer $($first.accessToken)" } -ContentType 'application/json' -Body (@{ currentPassword = $t.credentials.temporaryPassword; newPassword = 'my-own-password-1' } | ConvertTo-Json)
```

Admit a student into Class 8-B:

```powershell
$sec = (Invoke-RestMethod -Uri "$school/sections" -Headers $h).items | Where-Object { $_.className -eq 'Class 8' -and $_.name -eq 'B' }
$s = Invoke-RestMethod -Method Post -Uri "$school/students" -Headers $h -ContentType 'application/json' -Body (@{ fullName = 'Test Student'; admissionNumber = 'TEST-001'; sectionId = $sec.id; rollNumber = 26 } | ConvertTo-Json)
$s.credentials
```

An Admin cannot add an Admin (403); the Principal can:

```powershell
try { Invoke-RestMethod -Method Post -Uri "$school/staff" -Headers $h -ContentType 'application/json' -Body (@{ fullName = 'X'; staffType = 'admin' } | ConvertTo-Json) } catch { $_.ErrorDetails.Message }
```

## Staff accounts rules (2026-12-12, decided by the user)

| Rule                         | Detail                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Principal                    | Signs in by phone OTP only: no password, no password reset                                                                                                                                                                                                                                                                                                              |
| Vice Principal adds no staff | No `staff.manage`, `staff.leadership.manage` or `credentials.reset`: `POST /staff` (any type) and `teacher_addition` / `non_teaching_staff_addition` requests answer `403`. No migration was needed: the VP never held these keys, and they are not grantable                                                                                                           |
| Password resets              | Principal: Admins and Vice Principals (`staff.leadership.manage`), and, as before, teaching and non-teaching staff and students. Admin: teaching and non-teaching staff and students (`credentials.reset`); an Admin or VP account (the Admin's own included) answers `403`. Vice Principal: nobody (`403`). Nobody resets the Principal (no staff record, no password) |
| Optional first change        | Staff and students may skip "Set your password" until the temporary password expires (see First sign-in above)                                                                                                                                                                                                                                                          |

```powershell
# A teacher on a temporary password skips the change; at a later first-sign-in step sets their own
$t = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = 'SCH0001TS0001'; password = 'Kp7mQ2' } | ConvertTo-Json)
$ht = @{ Authorization = "Bearer $($t.accessToken)" }
(Invoke-RestMethod -Uri "$api/me" -Headers $ht).temporaryPasswordExpiresAt
Invoke-RestMethod -Method Post -Uri "$api/me/password/skip" -Headers $ht
Invoke-RestMethod -Method Post -Uri "$api/me/password" -Headers $ht -ContentType 'application/json' -Body (@{ currentPassword = 'Kp7mQ2'; newPassword = 'Teacher-Pass-2026' } | ConvertTo-Json)
```
