# Student App sign-in and the student's own data

Students sign in to the Student App with the username and password the school issued. V1 has only the Student role: **there is no parent sign-in and no parent account** (decisions: "Parent login out of V1, guardian = contact fields only"). The guardian's name, mobile and relation are contact data on the student record.

Migration: `20261211100000_student_guardian_relation`. Tests: `test/student-auth.int-spec.ts`, `test/isolation.int-spec.ts`.

## Guardian contact fields

`students.guardian_name`, `guardian_phone` (normalised to E.164) and `guardian_relation` (`father` | `mother` | `guardian`, nullable). They are set by `POST /students`, by a `student_admission` approval when it is applied, and by `PATCH /students/:studentId` (`guardianName`, `guardianPhone`, `guardianRelation`). Saving them never creates a user, a link or a membership.

## Endpoints

### Sign-in (public, rate-limited per IP and per username)

| Method and path       | Body                                    | Answer                                                                                    |
| --------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `POST /v1/auth/login` | `{ identifier, password, deviceName? }` | The usual sign-in result. `mustChangePassword: true` for a temporary password (see below) |

A temporary password (students; staff may skip the change, `docs/api/3a-accounts-setup-people.md`) allows only `GET /v1/me`, `PATCH /v1/me/preferences`, `POST /v1/me/password` and logout until it is replaced (`403 password_change_required` elsewhere). The Student App stores the session only after the change.

The Student App reads `GET /v1/me` right after sign-in. An account with no active `student` role (a staff member) is refused: the app calls `POST /v1/auth/logout` with that token, stores nothing, and shows "This app is for students".

### The signed-in student (`AuthenticatedGuard`)

| Method and path      | Answer                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `GET /v1/me/student` | `{ student }`: the caller's own record (`404 not_found` for anyone who is not a student) |

The student card: `id`, `fullName`, `admissionNumber`, `dateOfBirth`, `gender`, `status`, `guardianName`, `guardianPhone`, `guardianRelation`, `address`, `username`, `enrollment` (`sectionId`, `rollNumber`, `className`, `sectionName`, `academicYearName`, or null), `school` (`id`, `name`, `code`, `city`, `contactPhone`, `contactEmail`, `logoUrl`: always null, logos are not stored). Only admitted and active students get one.

### The student's syllabi

`GET /v1/schools/:schoolId/my-syllabi` (permission `syllabus.view_own`): the caller's own published syllabi (`docs/api/school-syllabus.md`). A school where the caller is not a member answers `404`; staff get `403`.

## Try it (PowerShell, API on http://localhost:3000)

With the username and temporary password the school issued:

```powershell
$api = "http://localhost:3000"
```

```powershell
$s = Invoke-RestMethod -Method Post -Uri "$api/v1/auth/login" -ContentType "application/json" -Body (@{ identifier = "sch0001s0001"; password = "<temporary password>" } | ConvertTo-Json)
```

```powershell
Invoke-RestMethod -Method Post -Uri "$api/v1/me/password" -Headers @{ Authorization = "Bearer $($s.accessToken)" } -ContentType "application/json" -Body (@{ currentPassword = "<temporary password>"; newPassword = "MyOwnPass#2026" } | ConvertTo-Json)
```

```powershell
$me = Invoke-RestMethod -Uri "$api/v1/me/student" -Headers @{ Authorization = "Bearer $($s.accessToken)" }
```

```powershell
Invoke-RestMethod -Uri "$api/v1/schools/$($me.student.school.id)/my-syllabi" -Headers @{ Authorization = "Bearer $($s.accessToken)" } | ConvertTo-Json -Depth 6
```
