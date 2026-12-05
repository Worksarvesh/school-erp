# National school directory (UDISE)

Read-only search over `school_directory`: the national UDISE list (about 14.9 lakh schools), a global reference table with no `school_id`. The API never writes to it. The owner role loads it with `\copy`. The app role may only SELECT it. RLS stays on, with a SELECT-only policy for the app role, as defense in depth.

The existing `GET /v1/directory/schools` is a different thing: it searches the schools that are on the platform (`schools`).

## Endpoints

| Method and path                                                         | Auth      | What it does                                                                       |
| ----------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------- |
| `GET /v1/school-directory?q=&stateCode=&district=&block=`               | signed in | Search. `q` or `stateCode` is required. Keyset pages. Rate-limited                 |
| `GET /v1/school-directory/:udiseCode`                                   | signed in | One school, or `404 not_found`                                                     |
| `GET /v1/school-directory/states`                                       | signed in | Distinct `{ stateCode, state }`, cached in memory                                  |
| `GET /v1/school-directory/states/:stateCode/districts`                  | signed in | Distinct district names of one state, cached in memory                             |
| `GET /v1/school-directory/states/:stateCode/districts/:district/blocks` | signed in | Distinct non-empty block names (roughly talukas) of one district, cached in memory |

Search parameters:

- `q`: up to 100 characters, trimmed. It ignores case, punctuation and spaces inside a word, and word order: `jd`, `j.d`, `J.D.`, `j d patil` and `patil jd` all find "J.D. PATIL SCHOOL". See "How q matches" below. It needs at least 3 letters or digits, or 2 when `stateCode` and `district` are both given; otherwise `400 validation_failed`.
- `stateCode`: exact state code.
- `district`: exact district name, as the districts list returns it.
- `block`: exact block name, as the blocks list returns it. Some schools have no block.
- `limit`: 1 to 50 (default 20).
- `cursor`: the `nextCursor` from the previous page of the same search. It is opaque: a UDISE code for a browse, a ranked position for a name search. Using one with the other kind of search gives `400 validation_failed`.

Without `q` or `stateCode` the API answers `400 validation_failed`, so the whole table is never scanned. Every item has these fields: `udiseCode`, `name`, `state`, `district`, `block`, `pincode`, `category`, `management`, `classFrom`, `classTo`, `board`, `village` (locality, e.g. "Wardhaman Nagar") and `cluster`. Every field but `udiseCode` may be null. `village` and `pincode` tell same-name schools apart; city schools often have no `block`.

### How q matches

The table has a generated column `name_norm`: the name in lowercase with everything but `a-z` and `0-9` removed ("J.D. PATIL SCHOOL" is `jdpatilschool`). Postgres fills it for every row, including rows loaded later.

1. `q` is split on spaces, and each word is normalized the same way. Words that become empty are dropped.
2. A school matches when every word is part of `name_norm` (`name_norm LIKE '%word%'` for each). A school that contains the whole query with the spaces removed ("j d" is `jd`) also contains every word, so it matches too.
3. Results come in this order: names that start with the whole query first, then the highest trigram similarity to it, then `udiseCode`. Without `q` they are ordered by `udiseCode`.
4. **Typo fallback:** when the first page finds nothing and `district` is given, the API returns up to 20 schools of that district (and of `stateCode`, if given) whose `word_similarity` to the query is at least 0.4, closest first. `nextCursor` is then `null`. For example, `gaytri` finds "GAYATRI CONVENT".

Only `a-z` and `0-9` count, so a name written in another script (such as Devanagari) has an empty `name_norm` and is found only by browsing.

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

| Query                     | Index                                                             |
| ------------------------- | ----------------------------------------------------------------- |
| `q` (name)                | `school_directory_name_norm_idx` (GIN, `extensions.gin_trgm_ops`) |
| `stateCode`, keyset order | `school_directory_state_code_udise_code_idx`                      |
| `stateCode` + `district`  | `school_directory_state_code_district_idx`                        |

`test/school-directory.int-spec.ts` checks that the name search can use the trigram index. The test table is tiny, so the test turns off sequential and plain index scans first: the bitmap scan that remains can only use `school_directory_name_norm_idx`. `school_directory_name_idx` (on `name`) is no longer used by the search.

Measured on 2026-12-04 on Singapore with Maharashtra only (104,903 rows), as `school_erp_app`:

- `j d` in Pune: 10 ms.
- `patil` across the state: 11 ms.
- `school` with no state, ranking every match: 250 ms.
- The typo fallback for `gaytri` in Pune: 33 ms.

These are the plans of the earlier `ILIKE` search on the full Singapore dev data (1,491,451 rows), measured on 2026-12-03 as `school_erp_app`:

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

A word of 3 or more characters can use the trigram index. That's why `q` needs at least 3. Inside one district the `(state_code, district)` index narrows the rows first, so 2 are enough.

**Loading data:** `name_norm` is a generated column, so a `\copy` into `school_directory` must name its columns, for example `\copy school_directory (udise_code, name, state_code, state, district, block, pincode, category, management, class_from, class_to, board, village, cluster) FROM ...`.
