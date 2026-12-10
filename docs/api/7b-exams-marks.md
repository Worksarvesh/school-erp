# Exams and marks

All routes are under `/v1/schools/:schoolId`. Sign in first (`docs/api/2a-auth.md`), then:

```powershell
$base = "http://localhost:3000/v1/schools/<schoolId>"
$h = @{ Authorization = "Bearer <accessToken>" }
```

| Route                                            | Permission                            | What it does                                                                                                          |
| ------------------------------------------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `GET /exams`                                     | `marks.read`                          | Exams of the active academic year                                                                                     |
| `POST /exams`                                    | `exams.manage`                        | `name`, `maxMarks`, `passMarks`. Same name twice: `409`                                                               |
| `GET /marks/mine`                                | `marks.read`                          | The classes and subjects the timetable gives the teacher                                                              |
| `GET /marks/sheets?examId=`                      | `marks.read` + `exams.manage`         | Every started sheet of an exam                                                                                        |
| `GET /marks/sheet?examId=&sectionId=&subjectId=` | `marks.read`                          | Students with their marks. Not your class: `403 not_your_class`                                                       |
| `PUT /marks/sheet`                               | `marks.enter` (own class and subject) | Save a draft or submit. Submitted: `409 already_submitted`                                                            |
| `PUT /marks/sheet/correction`                    | `marks.correct` (Admin, Principal)    | Correct a submitted sheet (same body); a draft: `409 not_submitted`. Audited `marks.corrected` with old and new marks |

A draft may be partial. `submit: true` needs marks or `absent` for every student and is final: the
teacher then gets `409 already_submitted`; the Admin or the Principal (`marks.correct`) can still change it through `PUT /marks/sheet/correction`, and the
old and new marks go to the audit log.

## Examples

```powershell
Invoke-RestMethod "$base/exams" -Method Post -Headers $h -ContentType 'application/json' -Body (@{ name = 'Unit Test 3'; maxMarks = 50; passMarks = 17 } | ConvertTo-Json)
```

```powershell
Invoke-RestMethod "$base/marks/mine" -Headers $h
```

```powershell
Invoke-RestMethod "$base/marks/sheet" -Method Put -Headers $h -ContentType 'application/json' -Body (@{ examId = '<examId>'; sectionId = '<sectionId>'; subjectId = '<subjectId>'; submit = $false; entries = @(@{ studentId = '<studentId>'; marks = 40; absent = $false }) } | ConvertTo-Json -Depth 4)
```
