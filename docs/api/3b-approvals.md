# Slice 3B: approvals engine

Requests that need the Vice Principal or the Principal (branch `feat/approvals`), with PowerShell commands to try them by hand. Run them **one at a time, from the repo root**, in the same PowerShell window (later commands reuse variables). Works in Windows PowerShell 5.1 and PowerShell 7.

## Who decides (product owner, 3 December 2026)

| Requester                                  | Who can approve                          |
| ------------------------------------------ | ---------------------------------------- |
| Admin                                      | Vice Principal or Principal              |
| Teaching staff                             | Vice Principal or Principal              |
| Non-teaching staff (and other staff roles) | Vice Principal or Principal              |
| Vice Principal                             | Principal only                           |
| Principal                                  | No approval: the change applies directly |

One exception by type (V1.2 decision C1): an **academic year** is decided by the Principal only, whoever sends it; it never shows in a Vice Principal's list.

| Rule                | Detail                                                                                                                                                                                                                                                          |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same for every type | One constant, `APPROVERS = [vice_principal, principal]`, in `apps/api/src/approvals/approval-rules.ts`, except `PRINCIPAL_ONLY_TYPES` (`academic_year`): `approversFor(role, type)`                                                                             |
| First decision wins | A request is in both the VP's and the Principal's queue. The decision is one `UPDATE … WHERE id = ? AND status = 'pending'`; if no row changed, the answer is `409 already_decided` naming who decided ("…already approved by Meera Kulkarni (Vice Principal)") |
| No self-approval    | The requester never approves or rejects their own request, even with an approver role (`403 self_approval`; also a database CHECK)                                                                                                                              |
| Reasons             | Reject needs a non-blank `reason` (else `400 validation_failed`); approve may carry a `note`                                                                                                                                                                    |
| Cancel              | Only the requester, only while pending (`409` afterwards)                                                                                                                                                                                                       |
| Apply               | Approving applies the change **in the same transaction**. If applying fails (for example the section already has a class teacher), everything rolls back and the request stays pending (`409`, "…the request is still pending")                                 |
| Audit               | `approvals.created`, `approvals.applied_directly`, `approvals.approved`, `approvals.rejected` (with the reason), `approvals.cancelled`: actor, role, time and request id, written in the same transaction                                                       |
| Roles               | A member with several roles in one school acts with the most senior one (Principal > VP > Admin > teaching > non-teaching > other staff). Students and parents never send or decide requests                                                                    |

## Types

| `type`                        | Prototype screen                                               | On approval                                                                                                                                              |
| ----------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `teacher_addition`            | Add Teacher                                                    | Creates the teacher's account, staff record and subjects (`payload` = the `POST /staff` body)                                                            |
| `non_teaching_staff_addition` | Add Non-Teaching Staff                                         | Creates the account and staff record (`payload` = the `POST /staff` body)                                                                                |
| `student_admission`           | Add Student                                                    | Admits and enrols the student (`payload` = the `POST /students` body)                                                                                    |
| `setup_change`                | Academic setup (`payload.change`, see below)                   | **Applies the change** in the decision's transaction (since 2026-12-09). Older requests with only `payload.op` record the decision                       |
| `academic_year`               | New academic year, or new dates (`payload.yearId`)             | **Creates or re-dates the year** (`{ name, startsOn, endsOn, status?, yearId? }`). Principal only. Older requests without `startsOn` record the decision |
| `holiday`                     | Add/change holiday (`payload.name`, `payload.from` YYYY-MM-DD) | Records the decision (holidays are slice 5)                                                                                                              |
| `fee_structure`               | Fee structure (`payload.classes`)                              | Records the decision (fees are out of V1; structure approval only)                                                                                       |
| `fees_allocation`             | Fees allocation                                                | Records the decision                                                                                                                                     |
| `timetable`                   | Class timetable (`payload.section`)                            | Records the decision (timetable is slice 7)                                                                                                              |
| `timetable_publication`       | Timetable publication                                          | Records the decision                                                                                                                                     |
| `staff_leave`                 | Staff leave (`payload.from`, `payload.to`)                     | Records the decision (leave is slice 6)                                                                                                                  |
| `room_swap`                   | Room swap (`payload.from`, `payload.to`)                       | Records the decision (slice 7)                                                                                                                           |
| `results_publication`         | Results publication                                            | With `payload.examId` (requester needs `exams.manage`): publishes the exam's results in the decision's transaction; without it only records the decision |
| `teacher_assignment_change`   | Teacher assignment change                                      | Records the decision                                                                                                                                     |

Every request also has `title`, `scope` and `detail`: the text the Approval Center shows. Extra payload fields of the "records the decision" types are kept as sent (at most 16 KB), so the app can apply the change after approval. Sending a staff or student type also needs `staff.manage` / `students.manage`; setup, year and timetable types need `academics.request_change` (Principal, Admin).

**Sign-in details.** An approved staff or student request creates the account, but the approval never shows a password to the approver and none is stored. The person who sent the request calls `POST /approvals/:id/credentials` to get the username and a new 6-character temporary password (a reset under the hood, audited as `staff.password_reset` / `students.password_reset`). The staff app does this by itself on the Request pending screen once the request is approved. It works **once** per request (`409 already_issued` after that; reset the password through the staff or student screens instead), and only for a requester who still holds `credentials.reset` (otherwise `403`, and the one issue is not used up).

## Setup changes (decided by the user 2026-12-09)

An Admin cannot write academic setup directly: the Admin role lost `academics.manage` (migration `20261213100000_setup_approvals_workspace_leaders`; the key can never be made grantable, so no per-member grant brings it back). Every setup change is a `setup_change` request; the Vice Principal or the Principal approves it and the API applies it in the same transaction, through the same service code as the direct routes (same checks, same audit entries, with the Admin as actor). The Principal's own request applies at once. Syllabus drafts stay direct for the Admin (`syllabus.edit`).

`payload.change` and its fields (each the body of the matching direct route, plus ids). `cls` and `docs` may be added for the app's own display.

| `change`                                 | Fields                                                                                                                                        | Direct route it stands for                |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `classes.bulk`                           | `academicYearId`, `classes [{ name, grade }]`, `sectionNames`                                                                                 | `POST /classes/bulk`                      |
| `class.update`                           | `classId`, `name?`, `displayOrder?`, `status?`, `sectionNames?` + `academicYearId` (the full section list: missing ones added, others closed) | `PATCH /classes/:id`                      |
| `class.delete`                           | `classId`                                                                                                                                     | closes the class (`status: inactive`)     |
| `section.create`                         | `academicYearId`, `classId`, `name`, `capacity?`, `schoolMediumId?`                                                                           | `POST /sections`                          |
| `section.update`                         | `sectionId`, `name?`, `capacity?`, `status?`, `schoolMediumId?` (section medium)                                                              | `PATCH /sections/:id`                     |
| `section.delete`                         | `sectionId`                                                                                                                                   | closes the section                        |
| `subject.create`, `subject.update`       | `name`, `code` / `subjectId`, `name?`, `status?`                                                                                              | `POST` / `PATCH /subjects`                |
| `class.subjects`                         | `classId`, `subjectNames` (a new name becomes a subject, code made from the name)                                                             | `PUT /classes/:id/subjects`               |
| `timings`                                | `academicYearId`, `workingDays`, `dayStart`, `dayEnd`, `periodMinutes`, `periodCount`                                                         | `PUT /academic-years/:id/timings`         |
| `medium.add`, `medium.remove`            | `languageCode`, `semiEnglish?` / `mediumId`                                                                                                   | `POST` / `DELETE /mediums`                |
| `profile`                                | `board`, `boardState?`, `boardOther?`, `minorityStatus`, `minorityDetail?`                                                                    | `PUT /profile`                            |
| `syllabus.publish`, `syllabus.unpublish` | `syllabusId`                                                                                                                                  | `POST /syllabi/:id/publish` / `unpublish` |

A change that cannot apply any more (a duplicate name, a medium in use) answers `409` and the request stays pending. Holiday, timetable, timetable publication, leave, room swap and results still only record the decision (their modules are later slices); fee structure requests are no longer sent by the app (fees are out of V1).

## Data

`approval_requests` (migration `20261204100000_approvals`): `id`, `school_id`, `type`, `payload` (JSON object), `title`, `scope`, `detail`, `requested_by` (membership id), `requester_role`, `status` (`pending` · `approved` · `rejected` · `cancelled`), `decided_by` (membership id), `decided_role`, `decided_at`, `decision_note`, `reject_reason`, `applied_ref` (the created staff or student id), `created_at`, `updated_at`. Indexes on `(school_id, status)` and `(school_id, requested_by)`. Composite foreign keys `(school_id, requested_by)` / `(school_id, decided_by)` → `school_memberships(school_id, id)`, so a request can never point at another school's member. CHECKs: decided ⇔ `decided_at`; rejected ⇒ reason; `decided_by ≠ requested_by` (except a Principal's own, applied directly). RLS `school_isolation`; the app role cannot delete or truncate.

## Permissions

| Key                 | Granted to                                         | Allows                                                       |
| ------------------- | -------------------------------------------------- | ------------------------------------------------------------ |
| `approvals.request` | Principal, Admin, VP, teachers, non-teaching staff | Send requests, list and cancel your own, get sign-in details |
| `approvals.decide`  | Principal, VP                                      | The approver's queue and inbox, approve, reject              |

Both show in `GET /v1/me` → `schools[].permissions`.

## Endpoints

All under `/v1/schools/:schoolId`.

| Method and path                          | Permission          | What it does                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /approvals`                        | `approvals.request` | `{ type, title, scope?, detail?, payload }` → `201 { request, applied }`. A Principal's request is stored approved and applied at once (`applied: true`, plus `credentials` for an account). An Admin's `teacher_addition` / `non_teaching_staff_addition` returns `credentials` too: the login exists from now on, with no school access until approved (see below) |
| `GET /approvals?status=`                 | `approvals.decide`  | The approver's list: requests the caller may decide (a VP never sees VP or Principal requests), never their own. `?status=pending` is the queue                                                                                                                                                                                                                      |
| `GET /approvals/inbox?status=`           | `approvals.decide`  | The combined queue: this school's requests to decide plus those of every Admin workspace under it where the caller decides (each school read in its own RLS context). Each item has `school { id, name, workspace }`; decide it at `/v1/schools/{school.id}/approvals/:id/approve` or `/reject` (the main school's path answers 404)                                 |
| `GET /approvals/mine`                    | `approvals.request` | The caller's own requests and their statuses, newest first                                                                                                                                                                                                                                                                                                           |
| `GET /approvals/:requestId`              | `approvals.request` | One request, for its requester or a member who may decide it (others: 404)                                                                                                                                                                                                                                                                                           |
| `POST /approvals/:requestId/approve`     | `approvals.decide`  | `{ note? }` → `200` the request. `403` not allowed / own request, `409` already decided or apply failed                                                                                                                                                                                                                                                              |
| `POST /approvals/:requestId/reject`      | `approvals.decide`  | `{ reason }` (required) → `200` the request                                                                                                                                                                                                                                                                                                                          |
| `POST /approvals/:requestId/cancel`      | `approvals.request` | Requester only, while pending → `200` the request (`status: cancelled`)                                                                                                                                                                                                                                                                                              |
| `POST /approvals/:requestId/credentials` | `approvals.request` | Requester only, approved staff or student request, once (`409` after) → `{ credentials: { username, temporaryPassword } }`. A staff addition whose login was given when it was sent answers `409` (`not_approved` while pending, `already_issued` after; reset the password instead)                                                                                 |

A request in the response: `id`, `type`, `title`, `scope`, `detail`, `payload`, `status`, `requestedBy { membershipId, name, role }`, `requesterRole`, `approvers` (roles that may decide it), `decidedBy`, `decidedRole`, `decidedAt`, `decisionNote`, `rejectReason`, `appliedRef`, `credentialsPending` (true until the requester collects the sign-in details of an approved addition; the staff app polls `GET /approvals/mine` every 15 s and on focus, and shows a "Get login details" button on the request's page while it is true), `createdAt`, `updatedAt`.

## Staff app

`apps/staff-web/src/bridge.js` points the prototype's approvals at these endpoints; the screens are unchanged.

- The Approval Center, the home counts, "Your requests" and Request pending read `GET /approvals/inbox` (deciders) and `GET /approvals/mine` when the school loads, and again every 30 seconds (redrawn only on list screens, never while a form or sheet is open).
- Add Teacher, Add Non-Teaching Staff and Add Student send a request; no staff or student record is created until it is approved (the old "teacher additions are immediate" workaround is gone). A staff addition's login details show on Request pending at once, with "They can sign in now; the app opens for them once the request is approved". The new staff member who signs in before approval sees "Verification Pending" ("Account Not Approved" once refused or cancelled); it looks again every 20 seconds and on focus, opens the app as soon as it is approved, and survives a reload. Holiday, timetable, academic year and setup requests the prototype makes are sent too; a fee structure is not (fees are out of V1).
- The Admin's setup screens (classes and sections, academic year, working days, subjects, school profile, mediums, section medium, syllabus publish) send `setup_change` / `academic_year` requests and say "sent to the Principal (or Vice Principal) for approval"; the screen keeps the current values until the change is approved, then reloads the school. The prototype's "Approve now (prototype bypass)" button only says the request waits for approval. Withdrawing a class or section request cancels it. Working days: the API keeps the school day (first student timing) and working days; the extra student and staff timings are not stored yet, and periods are 45 minutes.
- A workspace request in the inbox shows the workspace in the requester line ("Admin · Sunrise · Kavita Joshi"); the decision goes to that workspace's route.
- Approve and reject go to the API. A `409` shows the server's message ("This request was already rejected by Anita Sharma (Principal)") and reloads the list.
- An approver's own requests are left out of their decision list and counts; they show under "Your requests".

## Staff login issued when the request is sent (2026-12-11)

When an Admin (or a Vice Principal) sends a `teacher_addition` or `non_teaching_staff_addition`, the account is created in the same transaction: user, temporary password, and a school membership with status `invited`. The create response carries `credentials` once; the request has `credentialsPending: false`. Every school route needs an `active` membership, so the account can sign in and replace its temporary password but reads nothing of the school.

- Approve: the staff record is created for that same user and the membership becomes `active` (audit `staff.created`); no new password, no `credentials` in the response.
- Reject or cancel: the membership becomes `revoked`; the login still signs in and still sees no school.
- `GET /v1/me` adds `pendingSchools: [{ schoolId, name, role, status, addedAt }]` with `status` `pending` (invited) or `rejected` (revoked); `schools` lists active memberships only, as before.
- The account's user id is kept in the request's payload as `pendingUserId`, written by the server only: a client that sends it gets `400`, and it is never in API output.
- Requests sent before this change (no `pendingUserId`) keep the old flow: the account is created on approval and collected once with `POST /approvals/:id/credentials`.

With the demo VP from "Try it" below (an Admin's request works the same way):

```powershell
$body = @{ type = 'teacher_addition'; title = 'Add teacher'; payload = @{ fullName = 'Neha Patil'; staffType = 'teaching'; gender = 'female' } } | ConvertTo-Json
$sent = Invoke-RestMethod -Method Post -Uri "$school/approvals" -Headers $hv -ContentType 'application/json' -Body $body
$sent.credentials
```

The new teacher signs in, sets a password, and sees only the pending school:

```powershell
$t = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = $sent.credentials.username; password = $sent.credentials.temporaryPassword } | ConvertTo-Json)
$ht = @{ Authorization = "Bearer $($t.accessToken)" }
Invoke-RestMethod -Method Post -Uri "$api/me/password" -Headers $ht -ContentType 'application/json' -Body (@{ currentPassword = $sent.credentials.temporaryPassword; newPassword = 'Teacher-Pass-2026' } | ConvertTo-Json)
(Invoke-RestMethod -Uri "$api/me" -Headers $ht) | Select-Object schools, pendingSchools
```

After the Principal approves, the same account has the school:

```powershell
Invoke-RestMethod -Method Post -Uri "$school/approvals/$($sent.request.id)/approve" -Headers $hp -ContentType 'application/json' -Body '{}' | Select-Object status, appliedRef
(Invoke-RestMethod -Uri "$api/me" -Headers $ht).schools | Select-Object name, roles
```

## Demo data

`pnpm --filter api run seed` adds to Sunrise (SCH0001) two sign-ins (password = `SEED_DEMO_PASSWORD`; memberships only, no staff records): `vp.sunrise@demo.school-erp.test` (Vice Principal) and `teacher.sunrise@demo.school-erp.test` (teacher), and five requests: the teacher's leave and room swap (pending, VP or Principal), the VP's holiday (pending, Principal only), an approved results publication and a rejected leave. Re-running the seed puts them back in these states.

## Try it

Start everything and seed as in `docs/api/3a-accounts-setup-people.md`, then sign in as the demo VP and the demo Principal:

```powershell
$pw = (Get-Content .env | Where-Object { $_ -like 'SEED_DEMO_PASSWORD=*' }) -replace '^SEED_DEMO_PASSWORD=', ''
$api = 'http://localhost:3000/v1'
$vp = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = 'vp.sunrise@demo.school-erp.test'; password = $pw } | ConvertTo-Json)
$hv = @{ Authorization = "Bearer $($vp.accessToken)" }
$p = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = 'principal.sunrise@demo.school-erp.test'; password = $pw } | ConvertTo-Json)
$hp = @{ Authorization = "Bearer $($p.accessToken)" }
$school = "$api/schools/$((Invoke-RestMethod -Uri "$api/me" -Headers $hv).schools[0].schoolId)"
```

The VP's queue (the teacher's two requests; the VP's own holiday is not in it):

```powershell
(Invoke-RestMethod -Uri "$school/approvals?status=pending" -Headers $hv).items | Format-Table title, status, @{ n = 'by'; e = { $_.requestedBy.name } }
```

The Principal approves the leave first; the VP then gets 409 naming the Principal:

```powershell
$leave = (Invoke-RestMethod -Uri "$school/approvals?status=pending" -Headers $hp).items | Where-Object { $_.title -eq 'Staff leave, 2 days' }
Invoke-RestMethod -Method Post -Uri "$school/approvals/$($leave.id)/approve" -Headers $hp -ContentType 'application/json' -Body '{}' | Select-Object status, decidedRole
```

```powershell
try { Invoke-RestMethod -Method Post -Uri "$school/approvals/$($leave.id)/approve" -Headers $hv -ContentType 'application/json' -Body '{}' } catch { $_.ErrorDetails.Message }
```

The VP cannot approve their own holiday request (403); the Principal can:

```powershell
$hol = (Invoke-RestMethod -Uri "$school/approvals/mine" -Headers $hv).items | Where-Object { $_.type -eq 'holiday' -and $_.status -eq 'pending' }
try { Invoke-RestMethod -Method Post -Uri "$school/approvals/$($hol.id)/approve" -Headers $hv -ContentType 'application/json' -Body '{}' } catch { $_.ErrorDetails.Message }
```

```powershell
Invoke-RestMethod -Method Post -Uri "$school/approvals/$($hol.id)/approve" -Headers $hp -ContentType 'application/json' -Body (@{ note = 'Fine' } | ConvertTo-Json) | Select-Object status, decisionNote
```

A reject without a reason is a 400:

```powershell
$room = (Invoke-RestMethod -Uri "$school/approvals?status=pending" -Headers $hv).items | Select-Object -First 1
try { Invoke-RestMethod -Method Post -Uri "$school/approvals/$($room.id)/reject" -Headers $hv -ContentType 'application/json' -Body '{}' } catch { $_.ErrorDetails.Message }
```

## Known limits

| Limit                                                                                                                                                                            | Plan                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Holiday, timetable, leave, room swap and results only record the decision                                                                                                        | Each module's own slice applies them on approval         |
| Class 1 to 12 only: "Add class" for Nursery / LKG / UKG is refused (the API's grade is 1-12); subjects chosen in "Add class" are not sent (set them on the class after approval) | Later, with pre-primary grades                           |
| A class or section request survives a page reload in "Your requests" but not in the Classes and sections list of pending changes                                                 | If needed: keep the design's request data in the payload |
| A staff or student addition is not on the staff or student list until approved; the Admin sees it in "Your requests" and Request pending                                         | By design                                                |
| Changing a request that is already pending (the prototype refreshes holiday and fee requests in place) is not sent again; cancel and send a new one                              | `PATCH /approvals/:id` if needed                         |
| No push notification when a request is decided; the app refreshes every 30 seconds                                                                                               | Slice 5 (outbox + push)                                  |
