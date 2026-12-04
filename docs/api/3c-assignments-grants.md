# Slice 3C: teacher assignments, permission grants, temporary-password expiry

The rest of slice 3 (branch `feat/slice3-rest`), with PowerShell commands to try it by hand. Run them **one at a time, from the repo root**, in the same PowerShell window (later commands reuse variables).

Migration: `apps/api/prisma/migrations/20261204120000_assignments_grants_temp_expiry`. Tests: `apps/api/test/assignments-grants.int-spec.ts`.

## Teacher assignments

Who is class teacher and who teaches which subject in each section, now and in the past (`teacher_assignments`, owned by the staff module).

| Rule               | Detail                                                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kinds              | `class_teacher` (no subject) and `subject_teacher` (one subject). Database CHECK                                                                                                                                  |
| Academic year      | Taken from the section (sections already belong to one year), so no "active year" is needed                                                                                                                       |
| One at a time      | One open class teacher per section, one open class-teacher section per teacher, one open teacher per subject in a section (partial unique indexes)                                                                |
| History            | Never overwritten or deleted. A change closes the open row (`validTo`, `endedBy`) and inserts a new one. A trigger allows only that; the app role has no DELETE                                                   |
| First assignment   | A teacher added with `classTeacherOfSectionId` (directly or through an approved `teacher_addition`) gets an open class-teacher row                                                                                |
| Changes            | Only through a `teacher_assignment_change` request (approvals engine: Admin asks, VP or Principal approves; a Principal's request applies at once). The requester needs `staff.manage`                            |
| Conflicts          | If the change cannot apply (section already has a class teacher, subject already has a teacher, nothing to end), the approval answers `409` and the request stays pending                                         |
| `PATCH /staff/:id` | `classTeacherOfSectionId: null` ends the class-teacher assignment; a different section answers `409 assignment_change_required`. `status: inactive` ends every open assignment of that teacher                    |
| Old column         | `staff.class_teacher_section_id` is kept in step with the open class-teacher row (expand, then contract: a later release removes it). The migration created open rows for every active class teacher that existed |
| Audit              | `staff.assignment_started` / `staff.assignment_ended` (plus the approval's own entries)                                                                                                                           |

`teacher_assignment_change` payload (applied on approval):

| Field       | Value                                             |
| ----------- | ------------------------------------------------- |
| `action`    | `assign` or `end`                                 |
| `role`      | `class_teacher` or `subject_teacher`              |
| `staffId`   | An active teacher of the school                   |
| `sectionId` | An active section                                 |
| `subjectId` | Required for `subject_teacher`, refused otherwise |

A payload without `staffId` (what the staff app's older screens send) only records the decision, as before.

| Endpoint                                        | Permission       | Notes                                                                                                                            |
| ----------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/schools/:schoolId/teacher-assignments` | `academics.read` | Current assignments. Filters: `staffId`, `sectionId`; `includeEnded=true` adds history (names only, every staff member may read) |

## Per-member permission grants

One extra permission for one staff member (`user_permission_grants`, owned by tenancy with the permission catalogue). Designations still never grant anything.

| Rule           | Detail                                                                                                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grantable keys | Only keys marked `grantable` in `permissions`. Today: `inventory.manage` (Admin has it by role; the inventory module itself is slice 6). Leadership, account, credential, approval and grant keys never are |
| Who gets them  | Active staff of the school only (Admin, VP, teaching, non-teaching). A database trigger checks the key and the staff record too                                                                             |
| Who gives them | `permissions.grant`: Principal and Admin                                                                                                                                                                    |
| Guard          | A route is allowed when the member's roles grant the key **or** an open grant exists. Both are read on every request, so a revoke stops access at once. `/v1/me` lists granted keys too                     |
| One open grant | Per member and key (`409` for a second one). After a revoke a new grant is allowed                                                                                                                          |
| History        | Never deleted: a revoke sets `revokedAt`, `revokedBy`, `revokeReason`, once (trigger). The app role has no DELETE                                                                                           |
| Audit          | `permissions.granted`, `permissions.revoked` (category `security`)                                                                                                                                          |

| Endpoint                                                       | Permission          | Body / notes                                                                                                         |
| -------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/schools/:schoolId/permission-grants`                  | `permissions.grant` | Open grants and `grantable` keys. Filters: `userId`; `includeRevoked=true` adds history                              |
| `POST /v1/schools/:schoolId/permission-grants`                 | `permissions.grant` | `{ userId, permission, reason? }` (`userId` from the staff record). `400 not_grantable`, `400 invalid_member`, `409` |
| `POST /v1/schools/:schoolId/permission-grants/:grantId/revoke` | `permissions.grant` | `{ reason? }`. `409 already_revoked`, `404` for an unknown grant                                                     |

## Temporary-password expiry

| Rule       | Detail                                                                                                                                                                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How long   | 7 days from issue (`TEMP_PASSWORD_TTL_DAYS`, default 7), for new accounts and resets alike                                                                                                                                               |
| After that | Sign-in answers the usual `401 invalid_credentials` ("Invalid login details": no account enumeration). The audit entry `auth.login_failed` carries `reason: temporary_password_expired`. The Principal or Admin issues a new one (reset) |
| Issue time | `credentials.temp_password_issued_at`, set by a trigger whenever a temporary password is written and cleared when the user chooses their own. Temporary passwords issued before this migration have none and never expire                |
| Sessions   | Sessions that started before the expiry keep working (the user can still replace the password)                                                                                                                                           |

## Try it

Start the API and seed as in `docs/api/3a-accounts-setup-people.md`. Sign in as the demo Principal (mobile + OTP) and pick the school:

```powershell
$api = 'http://localhost:3000/v1'
$null = Invoke-RestMethod -Method Post -Uri "$api/auth/otp/request" -ContentType 'application/json' -Body (@{ phone = '9000010101' } | ConvertTo-Json)
$p = Invoke-RestMethod -Method Post -Uri "$api/auth/otp/verify" -ContentType 'application/json' -Body (@{ phone = '9000010101'; code = '999999' } | ConvertTo-Json)
$hp = @{ Authorization = "Bearer $($p.accessToken)" }
$school = "$api/schools/$((Invoke-RestMethod -Uri "$api/me" -Headers $hp).schools[0].schoolId)"
```

Add a teacher (or use one you added in the app) and pick a section:

```powershell
$t = (Invoke-RestMethod -Method Post -Uri "$school/staff" -Headers $hp -ContentType 'application/json' -Body (@{ fullName = 'Demo Teacher'; staffType = 'teaching' } | ConvertTo-Json)).staff
$sec = (Invoke-RestMethod -Uri "$school/sections" -Headers $hp).items[0]
```

Make them class teacher (the Principal's request applies at once), then read the assignments:

```powershell
$body = @{ type = 'teacher_assignment_change'; title = 'Teacher assignment change'; payload = @{ action = 'assign'; role = 'class_teacher'; staffId = $t.id; sectionId = $sec.id } } | ConvertTo-Json -Depth 4
(Invoke-RestMethod -Method Post -Uri "$school/approvals" -Headers $hp -ContentType 'application/json' -Body $body).request | Select-Object status, appliedRef
```

```powershell
(Invoke-RestMethod -Uri "$school/teacher-assignments?staffId=$($t.id)&includeEnded=true" -Headers $hp).items | Format-Table type, validFrom, validTo, @{ n = 'section'; e = { $_.section.name } }
```

Give the teacher `inventory.manage`, check `/v1/me` as that teacher would see it, then take it back:

```powershell
$g = Invoke-RestMethod -Method Post -Uri "$school/permission-grants" -Headers $hp -ContentType 'application/json' -Body (@{ userId = $t.userId; permission = 'inventory.manage'; reason = 'Store room' } | ConvertTo-Json)
$g | Select-Object permission, userName, open
```

```powershell
Invoke-RestMethod -Method Post -Uri "$school/permission-grants/$($g.id)/revoke" -Headers $hp -ContentType 'application/json' -Body (@{ reason = 'Done' } | ConvertTo-Json) | Select-Object permission, open, revokeReason
```

## Known limits

| Limit                                                                                                        | Plan                                                         |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| The staff app has no screen for assignment changes or grants yet (the design has none either)                | Wire when the screens exist (SCREEN-TRACEABILITY lists them) |
| `inventory.manage` guards no route yet                                                                       | Assets and inventory, slice 6                                |
| `POST /staff` still adds a teacher directly for callers with `staff.manage`; the app sends a request instead | Decide whether the API should require the request too        |
| `staff.class_teacher_section_id` still exists next to `teacher_assignments`                                  | Drop it in a later release (contract)                        |
| Demo seed has no assignments or grants (the seed adds no staff records)                                      | Add them when demo staff exist                               |
