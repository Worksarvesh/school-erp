# Preferred language (`/v1/me/preferences`)

The apps' UI language: English (`en`, the default), Hindi (`hi`) or Marathi (`mr`). Branch `feat/i18n`.

Migration: `apps/api/prisma/migrations/20261205100000_user_preferred_language`. Tests: `apps/api/test/auth.int-spec.ts` ("PATCH /v1/me/preferences"), `apps/api/test/users-rls-security.int-spec.ts` (section 6 and the column grants).

| Rule               | Detail                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Column             | `users.preferred_language VARCHAR(2) NOT NULL DEFAULT 'en'`, CHECK `('en', 'hi', 'mr')`. Existing users read `en`                                 |
| Who changes        | Only the signed-in user, for their own row: the body names no user, writes run in `withUserContext`, and the app role may UPDATE this column only |
| Validation         | `preferredLanguage` must be exactly `en`, `hi` or `mr` (lowercase). Anything else, or an extra field: `400 validation_failed`                     |
| Read               | `GET /v1/me` returns `preferredLanguage`                                                                                                          |
| Temporary password | Allowed, so the language can be set before the first password change                                                                              |
| Apps               | Before sign-in the apps keep the choice on the device. After sign-in the server value wins; a change in the app is sent here                      |

## Try it (PowerShell, from the repo root)

```powershell
$api = 'http://localhost:3000/v1'
$pw = ((Get-Content .env | Where-Object { $_ -match '^SEED_DEMO_PASSWORD=' }) -split '=', 2)[1]
function Show-ApiError { param([scriptblock]$Call) try { & $Call } catch { "HTTP $([int]$_.Exception.Response.StatusCode): $($_.ErrorDetails.Message)" } }
$login = Invoke-RestMethod -Method Post "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = 'principal.sunrise@demo.school-erp.test'; password = $pw } | ConvertTo-Json); $auth = @{ Authorization = "Bearer $($login.accessToken)" }
```

```powershell
(Invoke-RestMethod "$api/me" -Headers $auth).preferredLanguage
Invoke-RestMethod -Method Patch "$api/me/preferences" -Headers $auth -ContentType 'application/json' -Body (@{ preferredLanguage = 'mr' } | ConvertTo-Json)
Show-ApiError { Invoke-RestMethod -Method Patch "$api/me/preferences" -Headers $auth -ContentType 'application/json' -Body (@{ preferredLanguage = 'fr' } | ConvertTo-Json) }
Invoke-RestMethod -Method Patch "$api/me/preferences" -Headers $auth -ContentType 'application/json' -Body (@{ preferredLanguage = 'en' } | ConvertTo-Json)
```

The first command prints `en`, the second `{ preferredLanguage: mr }`, and the third `HTTP 400` with `validation_failed`.
