# School logo

Pilot 2026-12-15. One logo per school, stored privately and read only through the API.

| Route                            | Permission           | Who                                              |
| -------------------------------- | -------------------- | ------------------------------------------------ |
| `PUT /v1/schools/:schoolId/logo` | `school.logo.manage` | Principal, Admin (applied directly, no approval) |
| `GET /v1/schools/:schoolId/logo` | `school.read`        | every member of the school (staff and students)  |

`GET /v1/schools/:schoolId` and `GET /v1/me/student` (`school.logoUrl`) return `logoUrl`: the
path of the logo route with a version (`/v1/schools/<id>/logo?v=<id>`), or `null` without a logo.
It needs the `Authorization` header like every other route.

## Upload

The body is the raw image (no JSON, no multipart). `Content-Type` must be `image/png`,
`image/jpeg` or `image/webp` and must match the file's real type (magic bytes). At most 512 KB.

```powershell
$h = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Method Put -Uri "http://localhost:3000/v1/schools/$schoolId/logo" `
  -Headers $h -ContentType 'image/png' -InFile .\logo.png
# { "logoUrl": "/v1/schools/<schoolId>/logo?v=01a2..." }
```

Errors: `415 logo_type_not_allowed` (another type, or bytes that are not the declared type),
`413 logo_too_large`, `403` (teacher, VP, student, non-teaching staff), `404` (another school).
Every upload writes `school.logo_updated` to the audit log (content type and size only). The
previous object is deleted after the new one is saved.

## Read

```powershell
Invoke-WebRequest -Uri "http://localhost:3000/v1/schools/$schoolId/logo" -Headers $h -OutFile .\logo-copy.png
```

`200` with the image and its `Content-Type`, or `204` when the school has no logo.

## Storage

- Supabase Storage when `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET`
  are all set (REST API, private bucket, service-role key on the API server only).
- Otherwise local disk under `apps/api/storage/` (gitignored), for development and tests.

Object keys are `<schoolId>/logo/<uuidv7>.<png|jpg|webp>`; the key is kept in `schools.logo_key`.
