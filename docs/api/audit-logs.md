# School audit log (read-only)

The Principal and the Admin read their own school's audit entries (Play Store finding 4, decided by the user 2026-12-12). No new table: `audit_logs` already has RLS (`school_read`: `school_id = current_school_id()`) and stays append-only. Permission `audit.read` (Principal, Admin) is seeded by migration `20261217100000_audit_read`.

## Endpoint

| Method and path                        | Permission   | What it does                                        |
| -------------------------------------- | ------------ | --------------------------------------------------- |
| `GET /v1/schools/:schoolId/audit-logs` | `audit.read` | The school's entries, newest first, in cursor pages |

Query:

- `module`: optional, one `audit_module` value (`students`, `staff`, `attendance`, `exams`, …). Anything else: `400 validation_failed`.
- `limit`: 1 to 100 (default 50).
- `cursor`: the `nextCursor` from the previous page (an entry id, UUIDv7). Not a UUID: `400 validation_failed`.

Each item: `id`, `createdAt`, `action` (e.g. `students.updated`), `module`, `actorName` (null when the actor is not a member of the school), `actorRole`, `targetType`, `targetId`, `oldValue`, `newValue`, `reason`. Never the IP address, session or metadata. `nextCursor` is null on the last page.

Guard answers as everywhere: 401 signed out, 404 not a member of that school, 403 a member without `audit.read` (teachers, Vice Principals, staff, students).

## Try it (PowerShell)

```powershell
$h = @{ Authorization = "Bearer $token" }
$page = Invoke-RestMethod -Headers $h "http://localhost:3000/v1/schools/$schoolId/audit-logs?module=students&limit=20"
$page.items | Format-Table createdAt, action, actorName, targetType
if ($page.nextCursor) {
  Invoke-RestMethod -Headers $h "http://localhost:3000/v1/schools/$schoolId/audit-logs?module=students&limit=20&cursor=$($page.nextCursor)"
}
```
