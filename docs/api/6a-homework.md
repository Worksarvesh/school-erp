# Assignments (homework)

All routes are under `/v1/schools/:schoolId`. Sign in first (`docs/api/2a-auth.md`), then:

```powershell
$base = "http://localhost:3000/v1/schools/<schoolId>"
$h = @{ Authorization = "Bearer <accessToken>" }
```

| Route                                        | Permission        | What it does                                                                                                    |
| -------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `GET /homework/targets`                      | `homework.manage` | Classes, sections and subjects of the teacher's timetable                                                       |
| `POST /homework`                             | `homework.manage` | `sectionId`, `subjectId`, `title`, `dueDate`, optional `details`, `maxMarks`; the class's students are notified |
| `GET /homework`, `GET /homework/:homeworkId` | `homework.read`   | A teacher sees their own; Admin, VP and Principal see all                                                       |
| `PUT /homework/:homeworkId/records`          | `homework.manage` | Author only: `done` and optional `marks` per student                                                            |
| `GET /homework/mine`                         | `homework.own`    | The signed-in student's assignments                                                                             |

## Examples

```powershell
Invoke-RestMethod "$base/homework" -Method Post -Headers $h -ContentType 'application/json' -Body (@{ sectionId = '<sectionId>'; subjectId = '<subjectId>'; title = 'Exercise 7.3'; dueDate = '2026-12-12'; maxMarks = 10 } | ConvertTo-Json)
```

```powershell
Invoke-RestMethod "$base/homework/mine" -Headers $h
```

## Student app against the server

Without `EXPO_PUBLIC_API_URL` the student app shows sample data and skips sign-in. With it, students
sign in with their school username, and assignments come from the server (everything else is still
sample data). On a phone use the computer's network address:

```powershell
$env:EXPO_PUBLIC_API_URL = 'http://<computer-ip>:3000'
```

```powershell
pnpm --filter student-app exec expo start --clear
```

Expo web also needs the API started with `CORS_ORIGINS` listing its address.
