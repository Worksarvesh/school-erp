# School profile, mediums and school syllabus

Academic Setup records the school's board, the mediums it teaches in and its minority status. Each section has one of those mediums. A **school syllabus** is the school's own ordered chapter list for one (academic year, class, subject, medium). The Admin can copy chapters from a catalogue textbook (`docs/api/curriculum.md`) or type them, then edit them freely. Students see published syllabi only.

Decisions: `docs/decisions.md` "School profile and school syllabus". Migration: `20261208100000_school_profile_syllabus`.

## Who may do what

| Permission          | Roles                                        | Routes                                                                                                                              |
| ------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `school.read`       | every member                                 | `GET /profile`                                                                                                                      |
| `academics.read`    | Principal, VP, Admin, teachers, non-teaching | `GET /mediums`, `GET /syllabi…`, `GET /syllabus-suggestions`                                                                        |
| `academics.manage`  | Principal                                    | profile, mediums, section medium, publish / unpublish (an Admin sends these as `setup_change` requests, `docs/api/3b-approvals.md`) |
| `syllabus.edit`     | Principal, Admin                             | syllabus drafts: create, import, chapters, order, delete an unpublished syllabus                                                    |
| `syllabus.view_own` | student, parent                              | `GET /my-syllabi`                                                                                                                   |

Every write is audit-logged: `school.profile_updated`, `academics.medium_added`, `academics.medium_removed`, `academics.section_created` / `academics.section_updated` (with `schoolMediumId`), `syllabus.created`, `syllabus.imported`, `syllabus.published`, `syllabus.unpublished`, `syllabus.deleted`, `syllabus.chapter_added`, `syllabus.chapter_updated`, `syllabus.chapter_deleted`, `syllabus.chapters_reordered`.

## Endpoints (all under `/v1/schools/:schoolId`)

| Method and path                                                 | What it does                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GET /profile`                                                  | `board`, `boardState`, `boardOther`, `minorityStatus`, `minorityDetail` (null until set)                     |
| `PUT /profile`                                                  | Replaces the profile. `400 invalid_profile` when the rules below are broken                                  |
| `GET /mediums`                                                  | `{ items: [{ id, languageCode, semiEnglish, sectionCount }] }`                                               |
| `POST /mediums`                                                 | `{ languageCode, semiEnglish? }`. `409 conflict` if the school has it already                                |
| `DELETE /mediums/:mediumId`                                     | `204`. `409 medium_in_use` while a section or syllabus uses it                                               |
| `POST /sections`, `PATCH /sections/:sectionId`                  | Now also take `schoolMediumId`                                                                               |
| `GET /syllabus-suggestions?classId=&subjectId=&schoolMediumId=` | `{ reason, items }`: catalogue textbooks with `chapterCount` (clean only) and `match`                        |
| `GET /syllabi?academicYearId=&classId=&schoolMediumId=`         | Syllabi with `subjectName`, `status`, `chapterCount` (filters optional)                                      |
| `POST /syllabi`                                                 | `{ academicYearId, classId, subjectId, schoolMediumId }`: an empty draft. `409 conflict` if one exists       |
| `GET /syllabi/:syllabusId`                                      | The syllabus, `sourceBook` (title, medium, PDF link, clean chapter count, or null), `chapters`               |
| `DELETE /syllabi/:syllabusId`                                   | `204`, chapters go with it; `409 syllabus_published` for a published one (unpublish first)                   |
| `POST /syllabi/:syllabusId/import`                              | `{ bookId, replace? }`: copies the book's clean chapters. `409 syllabus_has_chapters` unless `replace: true` |
| `POST /syllabi/:syllabusId/publish` / `unpublish`               | `published` / `draft`. Publishing an empty syllabus: `400 syllabus_empty`                                    |
| `POST /syllabi/:syllabusId/chapters`                            | `{ title, section?, chapterNo?, topics? }`: added at the end; `topics` is a list, one entry per topic        |
| `PATCH /syllabi/:syllabusId/chapters/:chapterId`                | Any of those fields                                                                                          |
| `DELETE /syllabi/:syllabusId/chapters/:chapterId`               | `204`; a published syllabus left with no chapters is a draft again                                           |
| `PUT /syllabi/:syllabusId/chapters/order`                       | `{ chapterIds }`: every chapter exactly once, in the new order (`400 invalid_order` otherwise)               |
| `GET /my-syllabi`                                               | The caller's published syllabi with chapters (students)                                                      |

## Rules

**Profile.** `board` is `state_board`, `cbse`, `icse` or `other`. `state_board` needs `boardState` (V1: `Maharashtra` only) and only it may have one. `other` needs `boardOther` (e.g. `IB`) and only it may have one. `minorityStatus` is `none`, `linguistic` or `religious`; `minorityDetail` (e.g. `Gujarati`) only with the last two. It is a record only and never changes suggestions. The database CHECKs say the same.

**Mediums.** `languageCode` comes from the UDISE list in `packages/shared-types` (`MEDIUM_LANGUAGES`: `assamese` … `urdu`, `english`, `other`). `semiEnglish` is allowed for every language except English (`400 invalid_medium`). When a school has exactly one medium, every section without a medium gets it, and so does each new section. With several, a new section without `schoolMediumId` has none until the Admin sets it.

**Suggestions.** Only when `board = state_board` and `boardState = Maharashtra`, else `reason: "board_not_supported"`. Books of the class grade in one catalogue medium: the medium's language, except that a semi-English medium uses English-medium books for a school subject that maps to Mathematics or Science (`SEMI_ENGLISH_SUBJECTS`), and only for those. Every other subject (Social Science, languages, …) gets base-language books only. The school subject maps through `SUBJECT_ALIASES` (both in `apps/api/src/syllabus/syllabus.rules.ts`; for example Social Science → History, History and Civics, History and Political Science, Geography; Science → General Science, Science and Technology; EVS → Environmental Studies, The World Around Us; Maths → Mathematics), compared without case, punctuation or "&" vs "and". Books whose `subjectName` is the same name or an alias come first with `match: true`; the rest of the grade in that medium follows with `match: false`, each group in subject, title, bookId order. The app shows "Best match" only for `match: true`. No books (for example Punjabi): `reason: "no_books_for_medium"`. Books with `chapterCount: 0` are listed: the app shows the title and PDF link and lets the Admin type chapters.

**Import.** Copies only chapters with `needs_review = false`, in catalogue order, renumbered 1…n, with `section`, `chapterNo` and `title` exactly as stored, the catalogue `subtopics` split on commas, semicolons and line breaks into `topics` (trimmed, blanks dropped), and `sourceChapterId`. `source_book_id` and `source_chapter_id` have no foreign key: the catalogue is re-loaded with `TRUNCATE`. After that the school's copy is independent.

**Topics.** `topics` is a text array on `syllabus_chapters` (at most 100, each 1–300 characters after trimming; blank entries are dropped). On `PATCH` it replaces the whole list; leave it out to keep it.

**Students.** `GET /my-syllabi` uses the caller's own student record and its active enrollment: that year, the section's class and the section's medium, published syllabi only. Otherwise `items: []` and a `reason`: `not_a_student`, `not_enrolled`, `section_medium_not_set` or `none_published`. Parents get `200` with `not_a_student` until guardian links exist (slice 4); the app shows its empty state, never an error.

## Try it (PowerShell, repo root, API running on the local Docker database)

See `docs/api/curriculum.md` "Load the data" for pointing the API at the local database and loading the catalogue. Sign in as the demo Principal (mobile `9000010101`, OTP `999999`):

```powershell
$api = 'http://localhost:3000/v1'
```

```powershell
Invoke-RestMethod -Method Post "$api/auth/otp/request" -ContentType 'application/json' -Body (@{ phone = '9000010101' } | ConvertTo-Json)
```

```powershell
$login = Invoke-RestMethod -Method Post "$api/auth/otp/verify" -ContentType 'application/json' -Body (@{ phone = '9000010101'; code = '999999'; deviceName = 'PowerShell' } | ConvertTo-Json)
```

```powershell
$h = @{ Authorization = "Bearer $($login.accessToken)" }
```

```powershell
$s = "$api/schools/$((Invoke-RestMethod "$api/me" -Headers $h).schools[0].schoolId)"
```

```powershell
Invoke-RestMethod -Method Put "$s/profile" -Headers $h -ContentType 'application/json' -Body (@{ board = 'state_board'; boardState = 'Maharashtra'; minorityStatus = 'none' } | ConvertTo-Json)
```

```powershell
$m = Invoke-RestMethod -Method Post "$s/mediums" -Headers $h -ContentType 'application/json' -Body (@{ languageCode = 'marathi'; semiEnglish = $true } | ConvertTo-Json)
```

Pick a class and one of its subjects (create them in Academic Setup first if the school has none):

```powershell
$class = (Invoke-RestMethod "$s/classes" -Headers $h).items[0]
```

```powershell
$subject = (Invoke-RestMethod "$s/classes/$($class.id)/subjects" -Headers $h).items[0]
```

```powershell
Invoke-RestMethod "$s/syllabus-suggestions?classId=$($class.id)&subjectId=$($subject.id)&schoolMediumId=$($m.id)" -Headers $h | Select-Object -ExpandProperty items | Format-Table bookId, medium, subjectName, title, chapterCount
```

```powershell
$year = (Invoke-RestMethod "$s/academic-years" -Headers $h).items[0]
```

```powershell
$syl = Invoke-RestMethod -Method Post "$s/syllabi" -Headers $h -ContentType 'application/json' -Body (@{ academicYearId = $year.id; classId = $class.id; subjectId = $subject.id; schoolMediumId = $m.id } | ConvertTo-Json)
```

Copy the first suggestion's chapters (use a `bookId` from the table above):

```powershell
(Invoke-RestMethod -Method Post "$s/syllabi/$($syl.id)/import" -Headers $h -ContentType 'application/json' -Body (@{ bookId = 'PUT_A_BOOK_ID_HERE' } | ConvertTo-Json)).chapters | Format-Table sortOrder, chapterNo, title
```

```powershell
Invoke-RestMethod -Method Post "$s/syllabi/$($syl.id)/publish" -Headers $h
```
