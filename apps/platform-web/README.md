# Platform web app

For company staff only: Company Super Admin and School Verifier. They review principal verification requests and approve or reject them. This is plain HTML and JS with no build step and no design file. `scripts/serve.mjs` serves `public/` on port 5182 and forwards `/v1/*` to the API, so the browser talks to a single origin and needs no CORS.

## Run (PowerShell, repo root)

```powershell
pnpm --filter api run start:dev
```

```powershell
pnpm --filter platform-web run start
```

Open http://localhost:5182/. Sign in with `verifier@demo.school-erp.test` (School Verifier) or `superadmin@demo.school-erp.test` (Company Super Admin). The password is `SEED_DEMO_PASSWORD` from `.env` (run `pnpm --filter api run seed` once). Any other account gets "Not authorised".

`PORT` and `API_URL` change the port and the API address. Against the staging API on Render:

```powershell
$env:API_URL = 'https://school-erp-api.onrender.com'; pnpm --filter platform-web run start
```

Sign in there with the Super Admin that `pnpm --filter api run reset:staging` created (`SUPER_ADMIN_EMAIL`). The same app runs on Render as `school-erp-platform-web` (`render.yaml`).

## Screens

- **Sign in:** email or phone, and password (`POST /v1/auth/login`). After that, `GET /v1/platform/me` checks that the account is active platform staff. On `403` the app ends the session and shows "Not authorised".
- **Requests:** tabs for Pending, Approved and Rejected. Newest first, 20 a page, with Newer and Older buttons. Each row shows the principal, phone, school and place, type (UDISE school, new listing, or platform school) and the submitted date.
- **Request:**
  - The principal's details.
  - The school, by type:
    - for a UDISE school, the directory row: name, village, block, district, state, PIN, UDISE code, management, board and classes;
    - for a new listing, the typed name, address and PIN.
  - Conflicts: the school already has a verified principal, or other requests for the same school are pending.
  - Approve (asks for confirmation) and Reject (a reason of at least 10 characters). Afterwards the app returns to the list with a message.

## Security

- `noindex` is set both as a meta tag and as an `X-Robots-Tag` header.
- The page's Content Security Policy allows only its own scripts and styles, and the page can't be framed.
- Every API value is put into the page as text, never as HTML, because principals type these names and addresses.
- Tokens are kept in `sessionStorage`, so closing the tab signs out. When an access token expires, the app renews it once with the refresh token.
- Authorization lives in the API: `PlatformGuard` on every `/v1/platform/...` route records an audit entry for each call.
