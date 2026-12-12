# Student App data (own attendance, timetable, results; mark done)

All routes are under `/v1/schools/:schoolId`. Each one reads only the signed-in student's own data:
the student comes from the session, never from the request. Sign in first (`docs/api/student-auth.md`), then:

```powershell
$base = "http://localhost:3000/v1/schools/<schoolId>"
$h = @{ Authorization = "Bearer <accessToken>" }
```

| Route                                                                                           | Permission            | Who           | What it does                                                                                                                                             |
| ----------------------------------------------------------------------------------------------- | --------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /attendance/my`                                                                            | `attendance.view_own` | Student       | Academic year so far: `days` (`date`, `status`), student `holidays`, `months` and `overall` (present, absent, percent)                                   |
| `GET /timetable/mine`                                                                           | `timetable.view_own`  | Student       | Period settings and the own section's periods: `day` (0 = Monday), `periodNo`, `from`, `to`, `subjectName`, `teacherName`                                |
| `POST /homework/:homeworkId/done`                                                               | `homework.own`        | Student       | Marks an assignment of the own section done (`markedDoneOn` in `GET /homework/mine`); the teacher's `done` tick is separate                              |
| `GET /exams/my-results`                                                                         | `results.view_own`    | Student       | Published exams of the current year: own marks per subject, from submitted sheets of the own section only                                                |
| `POST /exams/:examId/publish-results`                                                           | `results.publish`     | Principal, VP | Students see the exam's results from now on (once; audited `exam.results_published`). `GET /exams` shows `resultsPublishedAt`                            |
| `GET /notices` (existing)                                                                       | `notices.read`        | Everyone      | A student gets notices for everyone, for students and for their own section                                                                              |
| `GET /homework/mine` (existing)                                                                 | `homework.own`        | Student       | Own section's assignments                                                                                                                                |
| `GET /calendar-events` (existing)                                                               | `calendar.read`       | Everyone      | Events screen (Play Store finding 14): the app asks for about 180 days back and 200 ahead and shows only `kind = event` for the whole school or students |
| `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` (existing) | `notifications.read`  | Everyone      | Bell → Notifications (finding 15): today a new assignment (`homework.assigned`, opens Home Work)                                                         |

Someone who is not an enrolled student gets empty answers (`enrolled: false`, no slots, no items).
Another section's assignment reads as 404 on `done`.

## Examples

```powershell
Invoke-RestMethod "$base/attendance/my" -Headers $h
Invoke-RestMethod "$base/timetable/mine" -Headers $h
Invoke-RestMethod "$base/exams/my-results" -Headers $h
Invoke-RestMethod "$base/homework/<homeworkId>/done" -Method Post -Headers $h
```

As the Principal or VP (the Admin sends a `results_publication` approval with `payload: { examId }`; the exam is published when the Principal or VP approves):

```powershell
Invoke-RestMethod "$base/exams/<examId>/publish-results" -Method Post -Headers $h
```
