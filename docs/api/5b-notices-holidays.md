# Slice 5B: notices, holidays and the school calendar

Branch `feat/notices-holidays`. Migrations: `apps/api/prisma/migrations/20261206100000_notices_calendar`, `20261206110000_notice_audiences`. Tests: `apps/api/test/notices-calendar.int-spec.ts`. Design change: `docs/decisions.md` "Notices and the school calendar".

## Rules

| Rule       | Detail                                                                                                                                                                                                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tables     | `notices`, `notice_sections` (notices module), `calendar_events` (calendar module), all with RLS. No DELETE for the app role                                                                                                                                               |
| Publishers | Principal, Vice Principal and Admin (`notices.publish`) publish, edit and withdraw notices                                                                                                                                                                                 |
| Audience   | `all`, `students`, `staff`, `teaching_staff`, `non_teaching_staff`, `admins` (the school's Admins), `sections` (with `sectionIds`; teachers of a section by assignment or timetable, and its students, see it). Sections are fixed after publishing (`400 sections_fixed`) |
| Who reads  | Students: all, students, their own section. Teachers: all, staff, teaching staff, and section notices only for the sections they teach (class teacher or subject teacher). Other staff: all, staff, non-teaching staff. Publishers: everything                             |
| States     | `current`, `scheduled` (publish date later; publishers only), `expired`, `withdrawn` (publishers only)                                                                                                                                                                     |
| Dates      | Publish date today or later (an edit may keep the notice's own date); expiry on or after the publish date                                                                                                                                                                  |
| Holidays   | Only through the `holiday` approval. Approval adds the calendar row, or changes it when the payload has `eventId`. Public and school holidays are one day; vacation and exam break keep the range                                                                          |
| Events     | `POST /calendar-events` by `calendar.manage` (Principal, Vice Principal, Admin); today or later                                                                                                                                                                            |
| Cancel     | Holidays and events are cancelled, never deleted; `includeCancelled=true` lists them                                                                                                                                                                                       |
| Attendance | `409 holiday` on a day with an active holiday for the whole school or for students                                                                                                                                                                                         |
| Audit      | `notices.published`, `notices.updated`, `notices.withdrawn`, `calendar.holiday_added`, `calendar.holiday_changed`, `calendar.event_added`, `calendar.cancelled`                                                                                                            |
| Not yet    | Attachments, push notifications, class-section choice in the staff app forms, read receipts                                                                                                                                                                                |

## Permissions (seeded by the migration)

| Key               | Roles                                                                  |
| ----------------- | ---------------------------------------------------------------------- |
| `notices.read`    | Principal, Vice Principal, Admin, Teacher, Non-teaching staff, Student |
| `notices.publish` | Principal, Vice Principal, Admin                                       |
| `calendar.read`   | Principal, Vice Principal, Admin, Teacher, Non-teaching staff, Student |
| `calendar.manage` | Principal, Vice Principal, Admin                                       |

## Endpoints

| Endpoint                                                     | Permission        | Notes                                                                                                  |
| ------------------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------ |
| `GET /v1/schools/:schoolId/notices`                          | `notices.read`    | `state` (default current); `{ state, items }`                                                          |
| `POST /v1/schools/:schoolId/notices`                         | `notices.publish` | `{ title, body?, category?, audience, sectionIds?, important?, publishOn?, expiresOn? }` → 201         |
| `PATCH /v1/schools/:schoolId/notices/:noticeId`              | `notices.publish` | Any of title, body, category, audience, important, publishOn, expiresOn (null clears); `409 withdrawn` |
| `POST /v1/schools/:schoolId/notices/:noticeId/withdraw`      | `notices.publish` | `409 already_withdrawn`                                                                                |
| `GET /v1/schools/:schoolId/calendar-events`                  | `calendar.read`   | `from`, `to` (at most 400 days), `includeCancelled`; entries overlapping the range                     |
| `POST /v1/schools/:schoolId/calendar-events`                 | `calendar.manage` | `{ name, startsOn, endsOn?, audience?, description? }` → an event                                      |
| `POST /v1/schools/:schoolId/calendar-events/:eventId/cancel` | `calendar.manage` | `409 already_cancelled`                                                                                |

Holiday request payload (`POST /approvals`, `type: holiday`): `{ name, from, to?, kind?, audience?, note?, eventId? }` with the app's labels (`Public holiday`, `School holiday`, `Vacation`, `Exam break`; `Whole school`, `Students only`, `Staff only`).

## Staff web

`apps/staff-web/src/bridge.js` (`BR.ncLoad`, `BR.snSave`, `BR.ntExp`, `BR.calendar`) and patches "notices: …", "admin school notice: …", "new notice: …", "notice sheet: …", "add event: …": the Admin's School Notice list, Send / Schedule / edit / delete; the Principal and Vice Principal's Notices (publish, remove, expired list); Admin holidays from the calendar (a change sends `eventId`, Remove cancels); the calendar month marks holidays and events, and Add event saves through the API.

## Try it (PowerShell, repo root, after signing in as in `5a-attendance.md`)

```powershell
Invoke-RestMethod -Method Post "$api/schools/$school/notices" -Headers $h -ContentType 'application/json' -Body '{"title":"Winter uniform","audience":"all"}'
```

```powershell
Invoke-RestMethod "$api/schools/$school/calendar-events?from=2026-12-01&to=2027-03-31" -Headers $h
```
