# Account deletion

Google Play requires an in-app way and a web way to ask for account deletion (Play Store finding 8, decided by the user 2026-12-12). A person asks; a Super Admin carries it out on the platform path. We reply within 7 days and complete the deletion within 30 days. A whole school is deleted only on the Principal's written request (not from the app).

Table `account_deletion_requests` (migration `20261218100000_account_deletion`). It is global (no `school_id`). RLS:

- a user reads and files only their own requests (`source = 'app'`);
- the web form inserts only when there is no user context (`source = 'web'`, `user_id` null);
- a Super Admin platform context reads and closes requests;
- the app role can never delete rows.

## Endpoints

| Method and path                                                   | Who                             | What it does                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /v1/me/deletion-request`                                    | signed in (any role, both apps) | Files a request for the caller's own account. If an open one exists, it is returned again. `200 { id, status, createdAt, completedAt }`. Audited `account.deletion_requested`.                                                                                                                                                                                                        |
| `POST /v1/account-deletion-requests`                              | public (web form)               | Body `{ contact, note? }`: `contact` is a username, mobile number or email as typed (3-254 characters), `note` up to 500 characters. The account is never looked up, so the answer is always `202 { received: true }`. Limit: 3 per hour per IP address (`429` after that). Audited, without the contact.                                                                             |
| `GET /v1/platform/account-deletion-requests`                      | Super Admin                     | The queue, oldest first. Query: `status` (`pending` default, `completed`, `closed`), `limit` 1-100, `cursor`. Each item: `id`, `source`, `status`, `contact`, `note`, `userId`, `user` (name, username), `createdAt`, `completedAt`.                                                                                                                                                  |
| `POST /v1/platform/account-deletion-requests/:requestId/complete` | Super Admin                     | Body `{ userId? }`. An in-app request erases its own account. For a web request, `userId` is the account the Super Admin matched to the contact; without it the request is closed with no erasure. Returns `{ id, status: 'completed' \| 'closed' }`. A closed request: `409 already_closed`. A platform staff account: `400`. Audited `account.erased` or `account.deletion_closed`. |

The `/me` request is limited to 60 per hour per IP address. It is that loose because staff-web forwards every staff request from one address. Repeats never add rows.

## What erasure does

The function `public.platform_erase_account(user_id)` (SECURITY DEFINER, owner `school_erp_auth_lookup`) runs only inside a Super Admin platform context. In one transaction it:

- ends every session and clears the stored device names;
- deletes the password;
- clears the username, phone and email;
- sets the name to "Deleted user" and the status to `disabled`;
- deletes the OTP challenges for that phone.

The request's `contact` and `note` are then cleared. School records (the student or staff file, attendance, marks, leave) belong to the school and are not touched. The deletion web page and the privacy policy say exactly this.

## Try it (PowerShell)

```powershell
# In the app (signed in)
Invoke-RestMethod -Method Post -Headers @{ Authorization = "Bearer $token" } -ContentType 'application/json' -Body '{}' "http://localhost:3000/v1/me/deletion-request"
# Web form
Invoke-RestMethod -Method Post -ContentType 'application/json' -Body '{"contact":"sch0001s0001","note":"for my son"}' "http://localhost:3000/v1/account-deletion-requests"
# Super Admin
$h = @{ Authorization = "Bearer $superAdminToken" }
$q = Invoke-RestMethod -Headers $h "http://localhost:3000/v1/platform/account-deletion-requests"
Invoke-RestMethod -Method Post -Headers $h -ContentType 'application/json' -Body (@{ userId = $q.items[0].userId } | ConvertTo-Json) "http://localhost:3000/v1/platform/account-deletion-requests/$($q.items[0].id)/complete"
```
