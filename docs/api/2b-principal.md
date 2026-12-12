# Slice 2B: principal OTP login, registration and verification

Endpoints added in slice 2B, with PowerShell commands to try each one by hand. Run them **one at a time, from the repo root**, in the same PowerShell window (later commands reuse variables from earlier ones). Works in Windows PowerShell 5.1 and PowerShell 7.

OTP uses the interim **fixed provider**: every code is `999999` (`OTP_FIXED_CODE`) and no SMS is sent. It must be chosen explicitly (`OTP_PROVIDER=fixed`) and works for every number only when `APP_ENV` is `development` or `test`. On staging and production it needs `OTP_FIXED_PHONES` (E.164 list) and its own `OTP_FIXED_CODE`: only listed numbers get the code, any other number gets `501 not_enabled` on `/otp/request` and `/otp/verify`; without the list the API refuses to start (2026-12-08 H1; list 2026-12-12, Play Store finding 5). Replacing it with a real SMS provider is a blocker for any production launch.

## Endpoints

| Method and path                                                     | Auth      | What it does                                                                                     |
| ------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------ |
| `POST /v1/auth/otp/request`                                         | public    | Starts an OTP login for a mobile number. Always `202 { expiresInSeconds }`, known number or not  |
| `POST /v1/auth/otp/verify`                                          | public    | Checks the code. Signs the principal in, or creates the account on a number's first login        |
| `GET /v1/directory/schools?q=`                                      | signed in | Finds schools by name or PIN (name, code, city, PIN only)                                        |
| `POST /v1/me/school-verification-requests`                          | signed in | Claims a school (platform or UDISE directory), or describes one not listed; resubmits            |
| `GET /v1/me/school-verification-requests`                           | signed in | The caller's own requests, newest first, with status and any rejection reason                    |
| `GET /v1/platform/me`                                               | verifier  | `{ userId, role }` of the signed-in platform staff member (the platform web app's sign-in check) |
| `GET /v1/platform/school-verification-requests?status=&order=`      | verifier  | The verification queue (default `pending`), `oldest` first (default) or `newest` first           |
| `GET /v1/platform/school-verification-requests/:requestId`          | verifier  | One request, with the principal's name and phone, the live UDISE row and `conflicts`             |
| `POST /v1/platform/school-verification-requests/:requestId/approve` | verifier  | Activates (or creates) the school and makes the requester its principal                          |
| `POST /v1/platform/school-verification-requests/:requestId/reject`  | verifier  | Rejects with a required `reason` (10 to 1000 characters after trimming)                          |
| `POST /v1/platform/schools`                                         | verifier  | Adds an unclaimed school to the directory                                                        |

`verifier` means active platform staff (School Verifier or Company Super Admin). Anyone else gets `403`; signed out gets `401`. Every platform call is audit-logged, allowed or not.

Decision details (2026-12-04, for the platform web app `apps/platform-web`):

- **Detail:** besides the request, it returns `directory`, the live UDISE row (block, management, board, `classFrom`/`classTo`), or `null` when the code is no longer in the directory. It also returns `conflicts: { schoolHasPrincipal, otherPendingRequests: [{ id, principalName, submittedAt }] }`. Other pending requests are those for the same `schoolId` or `udiseCode`.
- **Approve is idempotent:** the request row is locked (`FOR UPDATE`) first, so two clicks or two verifiers run one after the other. Approving an approved request returns `200` with the same `schoolId` and changes nothing, with no second audit entry. Rejecting a decided request is still `409 already_decided`.

## 0. Start everything

Add an OTP hash secret to `.env` once (at least 32 bytes; the API refuses to start without it):

```powershell
Add-Content .env "OTP_HASH_SECRET=$([Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48)))"
```

Start the database, apply migrations and load the demo data:

```powershell
docker compose up -d --wait
```

```powershell
pnpm --filter api exec prisma migrate deploy
```

```powershell
pnpm --filter api run seed
```

Start the API (leave this window open and use a second PowerShell window, at the repo root, for the rest):

```powershell
pnpm --filter api run start:dev
```

## 1. Setup

```powershell
$api = 'http://localhost:3000/v1'
```

```powershell
$pw = ((Get-Content .env | Where-Object { $_ -match '^SEED_DEMO_PASSWORD=' }) -split '=', 2)[1]
```

```powershell
function Show-ApiError { param([scriptblock]$Call) try { & $Call } catch { "HTTP $([int]$_.Exception.Response.StatusCode): $($_.ErrorDetails.Message)" } }
```

## 2. Existing principal signs in with OTP

Ask for a code for the Sunrise principal (any Indian format works):

```powershell
Invoke-RestMethod -Method Post "$api/auth/otp/request" -ContentType 'application/json' -Body (@{ phone = '9000010101' } | ConvertTo-Json)
```

Verify with the fixed code:

```powershell
$anita = Invoke-RestMethod -Method Post "$api/auth/otp/verify" -ContentType 'application/json' -Body (@{ phone = '9000010101'; code = '999999'; deviceName = 'PowerShell' } | ConvertTo-Json)
```

```powershell
$anita | Select-Object isNewUser, user
```

A wrong code gets `401 invalid_otp`; the fifth wrong try locks the code (`429`). Asking for a new code within 40 seconds (`OTP_RESEND_COOLDOWN_SECONDS` in `@school-erp/shared-types`, the same value as the apps' resend timer) gets `429 otp_resend_too_soon` with `retryAfterSeconds`, the seconds left; the code sent earlier stays valid for its 5 minutes. A sixth request within 15 minutes gets `429 too_many_requests`:

```powershell
Show-ApiError { Invoke-RestMethod -Method Post "$api/auth/otp/request" -ContentType 'application/json' -Body (@{ phone = '9000010101' } | ConvertTo-Json) }
```

## 3. New principal registers

Pick a number nobody uses yet and sign in; `isNewUser` is `true`:

```powershell
Invoke-RestMethod -Method Post "$api/auth/otp/request" -ContentType 'application/json' -Body (@{ phone = '9000010501' } | ConvertTo-Json)
```

```powershell
$newPrincipal = Invoke-RestMethod -Method Post "$api/auth/otp/verify" -ContentType 'application/json' -Body (@{ phone = '9000010501'; code = '999999' } | ConvertTo-Json)
```

```powershell
$np = @{ Authorization = "Bearer $($newPrincipal.accessToken)" }; $newPrincipal.isNewUser
```

Search the directory:

```powershell
(Invoke-RestMethod "$api/directory/schools?q=hillside" -Headers $np).items
```

Claim the unclaimed demo school `sch0003`:

```powershell
$schoolId = (Invoke-RestMethod "$api/directory/schools?q=hillside" -Headers $np).items[0].id
```

```powershell
$claim = Invoke-RestMethod -Method Post "$api/me/school-verification-requests" -Headers $np -ContentType 'application/json' -Body (@{ principalName = 'Kiran Joshi'; schoolId = $schoolId } | ConvertTo-Json)
```

```powershell
(Invoke-RestMethod "$api/me/school-verification-requests" -Headers $np).items | Select-Object id, status, schoolId
```

Until a verifier approves, the school stays closed to this principal (`404`):

```powershell
Show-ApiError { Invoke-RestMethod "$api/schools/$schoolId" -Headers $np }
```

A school that is not listed is described instead: `principalName`, `proposedName`, `proposedAddress` and `proposedPinCode` (6 digits). One pending request at a time (`409 request_pending`).

A school from the national UDISE directory (`GET /v1/school-directory`) is claimed with `udiseCode`:

```powershell
$udise = (Invoke-RestMethod "$api/school-directory?q=jd%20patil&stateCode=27&district=Pune" -Headers $np).items[0].udiseCode
$claim = Invoke-RestMethod -Method Post "$api/me/school-verification-requests" -Headers $np -ContentType 'application/json' -Body (@{ principalName = 'Kiran Joshi'; udiseCode = $udise } | ConvertTo-Json)
$claim | Select-Object id, status, udiseCode, udiseSnapshot
```

- Send exactly one of `schoolId`, `udiseCode`, or the unlisted fields; anything else is `400`.
- An unknown code gives `404 not_found`.
- A school already on the app with an active principal gives `409 already_registered`.
- Nothing is created at submit; the request keeps a snapshot of the directory row (`udiseSnapshot`).
- Several principals may claim the same UDISE school (design 5.1). The verifier picks one, and approving another then gives `409 school_has_principal`.
- On approval the school is found by its UDISE code, or created from the snapshot: village as `addressLine`, district as `city`, `state`, the PIN, and the next `sch` code.

## 4. Verifier approves or rejects

Sign in as the demo verifier (email + password):

```powershell
$vera = Invoke-RestMethod -Method Post "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = 'verifier@demo.school-erp.test'; password = $pw } | ConvertTo-Json)
```

```powershell
$vh = @{ Authorization = "Bearer $($vera.accessToken)" }
```

The queue (the seeded "Greenfield School" request from Neha is also there):

```powershell
(Invoke-RestMethod "$api/platform/school-verification-requests" -Headers $vh).items | Select-Object id, principalName, proposedName, schoolId
```

Approve the claim:

```powershell
Invoke-RestMethod -Method Post "$api/platform/school-verification-requests/$($claim.id)/approve" -Headers $vh
```

The new principal can now open the school:

```powershell
Invoke-RestMethod "$api/schools/$schoolId" -Headers $np
```

Reject the seeded request (a reason is required); Neha would see the reason and could resubmit with `previousRequestId`:

```powershell
$neha = (Invoke-RestMethod "$api/platform/school-verification-requests" -Headers $vh).items | Where-Object { $_.proposedName -like 'Greenfield*' }
```

```powershell
Invoke-RestMethod -Method Post "$api/platform/school-verification-requests/$($neha.id)/reject" -Headers $vh -ContentType 'application/json' -Body (@{ reason = 'Could not confirm with the school office' } | ConvertTo-Json)
```

A principal on the platform path gets `403`:

```powershell
Show-ApiError { Invoke-RestMethod "$api/platform/school-verification-requests" -Headers @{ Authorization = "Bearer $($anita.accessToken)" } }
```

## 5. Production guard

The API refuses to start with the fixed OTP provider outside development and test, and without an explicit `APP_ENV` (run each in a new window; it exits with an error):

```powershell
$env:APP_ENV = 'staging'; $env:OTP_PROVIDER = 'fixed'; pnpm --filter api run start
```

Close that window afterwards so the variables do not stick.

## 6. Audit log

Every OTP request, OTP result, verification decision and platform call is recorded in `audit_logs`, never with the code or the typed phone number:

```powershell
docker compose exec -T postgres psql -U postgres -d school_erp -c "SELECT created_at, action, actor_role, metadata FROM audit_logs ORDER BY created_at DESC LIMIT 10"
```
