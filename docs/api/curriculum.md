# Curriculum catalogue (Maharashtra Board textbooks)

Read-only catalogue of Maharashtra State Board (MSBSHSE) textbooks and their chapters for 2026-27, taken from eBalbharati. It lives in two global reference tables with no `school_id`: `curriculum_textbooks` and `curriculum_chapters`. The API never writes to them. The owner role loads them with `load.sql` (see "Load the data" below). The app role may only SELECT them, and RLS stays on with a SELECT-only policy.

Chapters whose title could not be read reliably (`needs_review = true`) are never returned, and neither is the reason. A book with no clean chapters is still listed, with `chapterCount: 0` and `chapters: []`. Titles come back exactly as stored, in the book's own script.

## Endpoints

| Method and path                        | Auth      | What it does                                                     |
| -------------------------------------- | --------- | ---------------------------------------------------------------- |
| `GET /v1/curriculum/textbooks?grade=`  | signed in | Textbooks of one grade, filtered, in keyset pages                |
| `GET /v1/curriculum/textbooks/:bookId` | signed in | One textbook with its clean chapters, or `404 not_found`         |
| `GET /v1/curriculum/subjects?grade=`   | signed in | Distinct subjects of one grade, with how many textbooks each has |

Parameters of both lists:

- `grade`: required, 1 to 12.
- `medium`: one of `English`, `Marathi`, `Hindi`, `Urdu`, `Gujarati`, `Kannada`, `Sindhi`, `Telugu`, `Tamil`, `Bengali` (exact case).
- `stream`: one of `General`, `Common`, `Science`, `Commerce`, `Arts`. A book matches when its `streams` contain this stream or `Common` (books shared by every stream in classes 11 and 12).
- `boardCode`: default `MSBSHSE`. `academicYear`: default `2026-27` (`YYYY-YY`).

Only `/textbooks` also takes:

- `subjectName`: the exact subject name, as `/subjects` returns it.
- `limit`: 1 to 100 (default 50).
- `cursor`: the `nextCursor` from the previous page (a `bookId`). An unknown one gives `400 validation_failed`.

Any other bad value, or an unknown parameter, gives `400 validation_failed`.

Textbooks come in `subjectName`, `title`, `bookId` order. Each item has `bookId`, `boardCode`, `academicYear`, `grade`, `stage`, `streams`, `medium`, `subjectCode`, `subjectName`, `subjectCategory`, `title`, `theoryMarks`, `marksWithOptions`, `hasPractical`, `sourceUrl` and `chapterCount` (clean chapters only). One textbook adds `curriculumFramework`, `learningOutcomes` and `chapters` (`id`, `sortOrder`, `section`, `chapterNo`, `title`, `subtopics`, in `sortOrder`). Subjects come ordered by `subjectCategory`, then `subjectName`.

Example: `GET /v1/curriculum/textbooks/TC1001` (from the integration test fixture):

```json
{
  "bookId": "TC1001",
  "boardCode": "MSBSHSE",
  "academicYear": "2026-27",
  "grade": 11,
  "stage": "Secondary",
  "streams": ["Science"],
  "medium": "Marathi",
  "subjectCode": "54",
  "subjectName": "Physics",
  "subjectCategory": "Science",
  "title": "भौतिकशास्त्र‍ भाग – १",
  "theoryMarks": 70,
  "marksWithOptions": 100,
  "hasPractical": true,
  "sourceUrl": "https://books.ebalbharati.in/pdfs/TC1001.pdf",
  "curriculumFramework": "NCF 2023",
  "learningOutcomes": "गती समजते.",
  "chapters": [
    {
      "id": "0192f0aa-0000-5000-8000-000000000001",
      "sortOrder": 1,
      "section": "भाग - 1",
      "chapterNo": "1",
      "title": "गती",
      "subtopics": "वेग, त्वरण"
    },
    {
      "id": "0192f0aa-0000-5000-8000-000000000003",
      "sortOrder": 3,
      "section": "भाग - 1",
      "chapterNo": "2",
      "title": "प्रकाश",
      "subtopics": null
    }
  ]
}
```

## Load the data (local Docker database)

`.env` points `MIGRATION_DATABASE_URL` and `DATABASE_URL` at the Supabase dev database, so these commands point both at the local Docker database `school_erp` for this PowerShell window only. Run them one at a time, from the repo root, in the same window.

Owner role (migrations):

```powershell
$env:MIGRATION_DATABASE_URL = ((Get-Content .env | Where-Object { $_ -match '^TEST_MIGRATION_DATABASE_URL=' }) -split '=', 2)[1] -replace '/school_erp_test', '/school_erp'
```

App role (the running API):

```powershell
$env:DATABASE_URL = ((Get-Content .env | Where-Object { $_ -match '^TEST_DATABASE_URL=' }) -split '=', 2)[1] -replace '/school_erp_test', '/school_erp'
```

Apply the migrations, then the demo data (for a user to sign in with):

```powershell
pnpm --filter api exec prisma migrate deploy
```

```powershell
pnpm --filter api run seed
```

Copy the CSVs and `load.sql` into the database container:

```powershell
docker compose cp C:\data\syllabus\clean\. postgres:/tmp/syllabus
```

Load them as the owner role, in one transaction (prints the row counts: 911, 3649, 2033):

```powershell
docker compose exec -T -w /tmp/syllabus postgres psql -U school_erp_owner -d school_erp -f load.sql
```

Start the API in this window (it keeps the two variables), and use a second window for the calls below:

```powershell
pnpm --filter api run start:dev
```

## Try it (PowerShell, second window, repo root)

```powershell
$api = 'http://localhost:3000/v1'
```

```powershell
$pw = ((Get-Content .env | Where-Object { $_ -match '^SEED_DEMO_PASSWORD=' }) -split '=', 2)[1]
```

```powershell
$login = Invoke-RestMethod -Method Post "$api/auth/login" -ContentType 'application/json' -Body (@{ identifier = 'verifier@demo.school-erp.test'; password = $pw } | ConvertTo-Json)
```

```powershell
$h = @{ Authorization = "Bearer $($login.accessToken)" }
```

```powershell
(Invoke-RestMethod "$api/curriculum/subjects?grade=11&medium=Marathi&stream=Science" -Headers $h).items
```

```powershell
$page = Invoke-RestMethod "$api/curriculum/textbooks?grade=11&medium=Marathi&stream=Science&limit=5" -Headers $h
```

```powershell
$page.items | Format-Table bookId, subjectName, title, chapterCount
```

```powershell
Invoke-RestMethod "$api/curriculum/textbooks?grade=11&medium=Marathi&stream=Science&limit=5&cursor=$($page.nextCursor)" -Headers $h
```

```powershell
(Invoke-RestMethod "$api/curriculum/textbooks/$($page.items[0].bookId)" -Headers $h).chapters | Format-Table sortOrder, chapterNo, title
```

Signed out, every route gives `401`:

```powershell
try { Invoke-RestMethod "$api/curriculum/subjects?grade=11" } catch { [int]$_.Exception.Response.StatusCode }
```
