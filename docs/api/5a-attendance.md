# Slice 5A: attendance (daily and period)

Branch `feat/attendance`, with PowerShell commands to try it by hand. Run them **one at a time, from the repo root**, in the same PowerShell window (later commands reuse variables).

Migration: `apps/api/prisma/migrations/20261205100000_attendance`. Tests: `apps/api/test/attendance.int-spec.ts`. Design change: `docs/decisions.md` "Attendance: daily and period".

## Rules

| Rule         | Detail                                                                                                                                                                                                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tables       | `attendance_registers` (one sheet) and `attendance_marks` (one student on one sheet), both with RLS. Owned by the attendance module                                                                                                                                               |
| Daily sheet  | One per section and day. Only the section's **class teacher** takes it                                                                                                                                                                                                            |
| Period sheet | One per section, day and period (1-15), with the subject. The **subject teacher** of that subject in that section, or the class teacher                                                                                                                                           |
| Copy         | `copy-from-daily` ("Mark same attendance as class teacher") copies today's daily sheet into the period sheet once. Later changes on either sheet do not touch the other                                                                                                           |
| Statuses     | `present` and `absent` only (no Late)                                                                                                                                                                                                                                             |
| Whole sheet  | A save sends every student with an active enrollment in the section, once. Missing, extra or repeated students are refused                                                                                                                                                        |
| Idempotent   | Saving replaces the sheet, so a retried request changes nothing. `Idempotency-Key` is accepted and needs no server storage                                                                                                                                                        |
| Same day     | Teachers write only today's sheets (India time). No future days for anyone                                                                                                                                                                                                        |
| Corrections  | Only members with `attendance.manage` (Admin, Principal) change a past day or a sheet they do not teach, with a required `reason` (`400 reason_required`); audited with `correction: true`, the reason, and each changed student's old and new status (`old_value` / `new_value`) |
| Audit        | `attendance.daily_saved`, `attendance.period_saved`, `attendance.period_copied` (counts only, no names)                                                                                                                                                                           |
| Not yet      | Monthly partitions (slice 8 hardening), timetable-driven periods (slice 7), notifications to parents (slice 5 notifications)                                                                                                                                                      |

## Permissions (seeded by the migration)

| Key                 | Roles                                     |
| ------------------- | ----------------------------------------- |
| `attendance.read`   | Principal, Vice Principal, Admin, Teacher |
| `attendance.mark`   | Teacher, Admin                            |
| `attendance.manage` | Admin                                     |

## Endpoints

| Endpoint                                                       | Permission        | Notes                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/schools/:schoolId/attendance/mine`                    | `attendance.mark` | Sections the caller teaches: `classTeacher` and the subjects they teach there; `today`                                                                                                                                                                                                                                                                               |
| `GET /v1/schools/:schoolId/attendance/registers`               | `attendance.read` | `sectionId`, `date`: the roster, the daily sheet (or null) and every period sheet                                                                                                                                                                                                                                                                                    |
| `GET /v1/schools/:schoolId/attendance/month`                   | `attendance.read` | `sectionId`, `month` (YYYY-MM): each day's daily sheet (present, absent, absent ids), each student's present/absent days and percentage, the month's percentage and student holidays. Days without a daily sheet count for nobody                                                                                                                                    |
| `GET /v1/schools/:schoolId/attendance/months`                  | `attendance.read` | `sectionId`: every month of the section's academic year up to today, with days taken, present and absent marks and the class percentage (students now on the roster)                                                                                                                                                                                                 |
| `GET /v1/schools/:schoolId/attendance/students/:studentId`     | `attendance.read` | `sectionId`, optional `month`: one roster student's present/absent days and percentage per month and overall; with `month`, that month's days (`present` / `absent`) and student holidays. `404 student_not_in_section`                                                                                                                                              |
| `PUT /v1/schools/:schoolId/attendance/daily`                   | `attendance.mark` | `{ sectionId, date, marks: [{ studentId, status }] }`                                                                                                                                                                                                                                                                                                                |
| `PUT /v1/schools/:schoolId/attendance/period`                  | `attendance.mark` | `{ sectionId, date, periodNo, subjectId, marks }`                                                                                                                                                                                                                                                                                                                    |
| `POST /v1/schools/:schoolId/attendance/period/copy-from-daily` | `attendance.mark` | `{ sectionId, date, periodNo, subjectId }`; `409 daily_not_taken` before the daily sheet                                                                                                                                                                                                                                                                             |
| `POST /v1/schools/:schoolId/attendance/reset`                  | `attendance.mark` | Reset: `{ sectionId, date, studentId, periodNo?, subjectId?, reason? }` clears one student's mark (back to unmarked) on the daily sheet, or on a period sheet with both `periodNo` and `subjectId`. Same rules as saving (teacher same day; Admin later with `reason`). Audited as `attendance.mark_reset` with the old status; `404 not_marked` if there is no mark |

Who writes: a teacher saves their own sheets on the same day only (since 2026-12-09 the class teacher no longer corrects past days). The Admin (`attendance.manage`) corrects any day with a `reason` in the body; the audit entry has `correction: true`, the reason, and the old and new status of every student who changed. A teacher on a past day gets `403 day_closed`.

Errors: `400 future_date`, `400 marks_incomplete`, `400 student_not_in_section`, `400 duplicate_student`, `403 not_class_teacher`, `403 not_subject_teacher`, `403 day_closed`, `404 section_not_found`, `409 daily_not_taken`, `409 period_taken` (period already taken for another subject), `409 attendance_busy` (two first saves at the same moment; try again).

## Try it

Sign in as the class teacher (the password is the one your school gave you; never paste it into chat):

```powershell
$api = 'http://localhost:3000/v1'
$cred = Get-Credential -Message 'Class teacher username and password'
$login = Invoke-RestMethod -Method Post "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = $cred.UserName; password = $cred.GetNetworkCredential().Password; deviceName = 'PowerShell' } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.accessToken)" }
$school = (Invoke-RestMethod "$api/me" -Headers $h).schools[0].schoolId
```

What do I teach, and who is on the roster today?

```powershell
$mine = Invoke-RestMethod "$api/schools/$school/attendance/mine" -Headers $h
$sec = $mine.items[0].sectionId
$reg = Invoke-RestMethod "$api/schools/$school/attendance/registers?sectionId=$sec&date=$($mine.today)" -Headers $h
$month = Invoke-RestMethod "$api/schools/$school/attendance/month?sectionId=$sec&month=$($mine.today.Substring(0,7))" -Headers $h
$month.summary   # daysTaken, present, absent, percent
$reg.roster | Format-Table rollNumber, fullName
```

Everyone present except the first student:

```powershell
$marks = @($reg.roster | ForEach-Object { @{ studentId = $_.studentId; status = 'present' } })
$marks[0].status = 'absent'
Invoke-RestMethod -Method Put "$api/schools/$school/attendance/daily" -Headers ($h + @{ 'Idempotency-Key' = [guid]::NewGuid() }) -ContentType 'application/json' -Body (@{ sectionId = $sec; date = $mine.today; marks = $marks } | ConvertTo-Json -Depth 4)
```

As the subject teacher (sign in again as them, same steps), copy the class teacher's sheet into period 1:

```powershell
$subject = $mine.items[0].subjects[0].id
Invoke-RestMethod -Method Post "$api/schools/$school/attendance/period/copy-from-daily" -Headers $h -ContentType 'application/json' -Body (@{ sectionId = $sec; date = $mine.today; periodNo = 1; subjectId = $subject } | ConvertTo-Json)
Invoke-RestMethod -Method Post "$api/schools/$school/attendance/reset" -Headers $h -ContentType 'application/json' -Body (@{ sectionId = $sec; date = $mine.today; studentId = '<studentId>' } | ConvertTo-Json)
```

## Teacher screen: history (staff web, user's flow 2026-12-07)

On the teacher Attendance screen the sheet has **Select / Present all / Absent all** above the students (in place of "All present"). The **History** tab lists the months of the year with the class percentage; a month opens its calendar (each day's percentage), a day lists its present and absent students (each with their month percentage, collapsible), a student shows every month and overall, and a month of that student shows each day as P or A. Code: `apps/staff-web/src/bridge.js` (`atMonths`, `atDay`, `atStudent`, `atStudentMonth`, views `athm`, `athd`, `aths`, `athsm`). These screens are not in the approved design; they use the design's own classes.
