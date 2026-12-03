# National school directory (UDISE)

Read-only search over `school_directory`: the national UDISE list (about 14.9 lakh schools), a global reference table with no `school_id`. The API never writes to it. The owner role loads it with `\copy`. The app role may only SELECT it. RLS stays on, with a SELECT-only policy for the app role, as defense in depth.

The existing `GET /v1/directory/schools` is a different thing: it searches the schools that are on the platform (`schools`).

## Endpoints

| Method and path                                        | Auth      | What it does                                                                      |
| ------------------------------------------------------ | --------- | --------------------------------------------------------------------------------- |
| `GET /v1/school-directory?q=&stateCode=&district=`     | signed in | Search. `q` or `stateCode` is required. Keyset pages on `udiseCode`. Rate-limited |
| `GET /v1/school-directory/:udiseCode`                  | signed in | One school, or `404 not_found`                                                    |
| `GET /v1/school-directory/states`                      | signed in | Distinct `{ stateCode, state }`, cached in memory                                 |
| `GET /v1/school-directory/states/:stateCode/districts` | signed in | Distinct district names of one state, cached in memory                            |

Search parameters:

- `q`: 3 to 100 characters, trimmed. It matches any part of the name, ignoring case (`ILIKE '%q%'`). `%`, `_` and `\` are matched literally.
- `stateCode`: exact state code.
- `district`: exact district name, as the districts list returns it.
- `limit`: 1 to 50 (default 20).
- `cursor`: the `nextCursor` from the previous page.

Without `q` or `stateCode` the API answers `400 validation_failed`, so the whole table is never scanned. Every item has these fields: `udiseCode`, `name`, `state`, `district`, `block`, `pincode`, `category`, `management`, `classFrom`, `classTo` and `board`.

Limits:

- **Rate:** 60 searches a minute per IP, then `429 too_many_requests`. It's in memory, like the auth limit, so it moves to Redis with slice 5. The other three routes are not rate-limited.
- **Time:** each search may run for 3 s (`SET LOCAL statement_timeout`). After that the API answers `400 query_too_broad` and asks for a state, a district or more of the name. A common word such as `school` matches about 3.8 lakh rows and took 11 to 15 s to sort, so without this limit one request could hold a database connection that long.
- **Cache:** the state and district lists are cached until the API restarts. An empty answer is not cached, so loading the data after the API starts still works.

## Try it (PowerShell, repo root, API running)

```powershell
$api = 'http://localhost:3000/v1'
$login = Invoke-RestMethod -Method Post "$api/auth/login" -ContentType 'application/json' `
  -Body (@{ identifier = 'principal.sunrise@demo.school-erp.test'; password = $env:SEED_DEMO_PASSWORD } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.accessToken)" }

(Invoke-RestMethod "$api/school-directory/states" -Headers $h).items
(Invoke-RestMethod "$api/school-directory/states/27/districts" -Headers $h).items
$page = Invoke-RestMethod "$api/school-directory?q=kendriya&stateCode=27&limit=5" -Headers $h
$page.items | Format-Table udiseCode, name, district
Invoke-RestMethod "$api/school-directory?q=kendriya&stateCode=27&limit=5&cursor=$($page.nextCursor)" -Headers $h
Invoke-RestMethod "$api/school-directory/$($page.items[0].udiseCode)" -Headers $h
```

## Indexes and query plans

| Query                     | Index                                                        |
| ------------------------- | ------------------------------------------------------------ |
| `q` (name)                | `school_directory_name_idx` (GIN, `extensions.gin_trgm_ops`) |
| `stateCode`, keyset order | `school_directory_state_code_udise_code_idx`                 |
| `stateCode` + `district`  | `school_directory_state_code_district_idx`                   |

`test/school-directory.int-spec.ts` checks that the name search can use the trigram index. The test table is tiny, so the test turns off sequential and plain index scans first: the bitmap scan that remains can only use `school_directory_name_idx`.

These are the plans on the full Singapore dev data (1,491,451 rows), measured on 2026-12-03 as `school_erp_app`:

```
EXPLAIN ANALYZE SELECT udise_code FROM school_directory
WHERE name ILIKE '%kendriya%' ORDER BY udise_code LIMIT 21;

Limit
  -> Sort (top-N heapsort)
     -> Bitmap Heap Scan on school_directory (actual rows=1124)
        -> Bitmap Index Scan on school_directory_name_idx (actual rows=1126)
Execution Time: 868 ms (cold)
```

Browsing one state with no name (`stateCode=27`) walked the primary key and filtered out 11.2 lakh rows (8.6 s). With `school_directory_state_code_udise_code_idx` the API answers in about 0.7 s, network included.

A name that is 3 characters or longer can use the trigram index. That's why `q` needs at least 3.
