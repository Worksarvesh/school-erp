# Timetable, teacher leave, substitutes and notifications

All routes are under `/v1/schools/:schoolId`. Sign in first (`docs/api/2a-auth.md`), then:

```powershell
$base = "http://localhost:3000/v1/schools/<schoolId>"
$h = @{ Authorization = "Bearer <accessToken>" }
```

| Route                                                                                | Permission             | What it does                                                                                                                      |
| ------------------------------------------------------------------------------------ | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `GET /timetable`                                                                     | `timetable.read`       | Period settings and weekly slots (`day` 0 = Monday to 5)                                                                          |
| `PUT /timetable`                                                                     | `timetable.manage`     | Replaces both. A teacher in two classes at once: `409 teacher_clash`                                                              |
| `POST /leave`                                                                        | `leave.apply`          | Own request: `leaveType` (casual, sick, earned, other), `from`, `to`, `reason`                                                    |
| `GET /leave/mine`, `POST /leave/:leaveId/cancel`                                     | `leave.apply`          | Own requests; withdraw a pending one                                                                                              |
| `GET /leave`, `GET /leave/:leaveId`                                                  | `leave.decide`         | Requests; one request with the periods it affects                                                                                 |
| `POST /leave/:leaveId/approve`, `/reject`                                            | `leave.decide`         | `reject` needs `reason`. Own request: `403 own_request`. Principal and VP only (the Admin has no `leave.decide` since 2026-12-09) |
| `GET /substitutions?date=`                                                           | `substitutions.manage` | Covered and uncovered periods of a day                                                                                            |
| `GET /substitutions/free?date=&periodNo=&subjectId=`                                 | `substitutions.manage` | Teachers free and not on leave                                                                                                    |
| `POST /substitutions`, `PATCH /substitutions/:id`, `POST /substitutions/:id/cancel`  | `substitutions.manage` | Assign, change, cancel; both teachers are notified                                                                                |
| `GET /substitutions/mine?date=`                                                      | `attendance.mark`      | Own cover for a day                                                                                                               |
| `GET /attendance/substitute/:substitutionId`                                         | `attendance.mark`      | Roster and daily sheet, only on the covered date                                                                                  |
| `GET /attendance/daily-status?date=`                                                 | `attendance.read`      | Which classes are marked, and by whom                                                                                             |
| `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` | `notifications.read`   | Own in-app notifications                                                                                                          |

## Examples

```powershell
Invoke-RestMethod "$base/leave" -Method Post -Headers $h -ContentType 'application/json' -Body (@{ leaveType = 'sick'; from = '2026-12-10'; to = '2026-12-10'; reason = 'Fever' } | ConvertTo-Json)
```

```powershell
Invoke-RestMethod "$base/leave/<leaveId>/approve" -Method Post -Headers $h
```

```powershell
Invoke-RestMethod "$base/substitutions/free?date=2026-12-10&periodNo=1" -Headers $h
```

```powershell
Invoke-RestMethod "$base/substitutions" -Method Post -Headers $h -ContentType 'application/json' -Body (@{ date = '2026-12-10'; sectionId = '<sectionId>'; periodNo = 1; substituteStaffId = '<staffId>' } | ConvertTo-Json)
```

The daily sheet is saved with `PUT /attendance/daily` (`docs/api/5a-attendance.md`). The substitute of
Period 1 may save it on that date; if someone else already did, `409 already_marked`.
