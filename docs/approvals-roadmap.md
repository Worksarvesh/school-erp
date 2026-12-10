# Approvals Engine (Slice 3 rest): Roadmap

Step-by-step plan for moving approvals from the on-device prototype data to the real API. Nothing is built yet; this is the plan to review before coding starts.

Created: 3 December 2026 · Planned branch: `feat/approvals` (not pushed)

**Legend:** ✅ done · 🔨 in progress · ⏳ next · ❓ needs a decision

## 1. Goal

Today the Approval Center in the staff app (`apps/staff-web`, shown in the Expo app `apps/school-app`) keeps requests in the page's memory, so a request made on one device is never seen on another. This work stores every request in the API, applies the change when it is approved, and switches only the app's data source. **The screens do not change.**

## 2. Business rules (decided by the product owner)

| Requester          | Who can approve                          |
| ------------------ | ---------------------------------------- |
| Admin              | Vice Principal or Principal              |
| Teaching staff     | Vice Principal or Principal              |
| Non-teaching staff | Vice Principal or Principal              |
| Vice Principal     | Principal only                           |
| Principal          | No approval: the change applies directly |

| Rule                 | Meaning                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| One rule for all     | Same approvers for every type: `APPROVERS = [VICE_PRINCIPAL, PRINCIPAL]`, easy to make per-type later |
| First decision wins  | Atomic `UPDATE … WHERE status = 'pending'`; the loser gets 409 "already decided by …"                 |
| No self-approval     | A requester never approves or rejects their own request                                               |
| Reject needs reason  | Reject without a reason = 400; approve may carry a note                                               |
| Cancel               | Only the requester, only while pending                                                                |
| Audit                | Create, approve, reject, cancel: actor, time, request id                                              |
| Apply in transaction | Approve and apply in one transaction; a failed apply rolls back and the request stays pending         |
| Tenancy              | Own school only; RLS + isolation test suite                                                           |

## 3. Approval types found in the prototype

| #     | Type                                                                                    | Created by today                                    | API table to apply into    |
| ----- | --------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------- |
| 1     | Teacher addition                                                                        | Admin                                               | ✅ `staff`                 |
| 2     | Non-teaching staff addition                                                             | Admin                                               | ✅ `staff`                 |
| 3     | Student admission                                                                       | Admin                                               | ✅ `students` + enrollment |
| 4–9   | Add / edit / delete class; add / edit / delete section                                  | Admin (academic setup)                              | ✅ `classes`, `sections`   |
| 10    | New academic year                                                                       | Admin                                               | ✅ `academic_years`        |
| 11    | Holiday (new or change)                                                                 | Admin                                               | ❌ none yet (slice 5)      |
| 12    | Fee structure                                                                           | Admin                                               | ❌ none (fees out of V1)   |
| 13    | Class timetable                                                                         | Admin                                               | ❌ none yet (slice 7)      |
| 14–18 | Staff leave, room swap, results publication, teacher assignment change, fees allocation | Sample data only (teacher buttons are toasts today) | ❌ none yet                |

## 4. Decisions needed before coding

| #   | Question                                                                                           | Recommendation                                                                                                                                                     | Status |
| --- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| D1  | Types 11–18 have no table: what does "apply" do?                                                   | **Approval-only** for now: the server stores the decision; the app applies locally as today. Real apply joins when each slice ships. Listed in known limits.       | ❓     |
| D2  | Staff / student additions: who sees the temporary password?                                        | Account is created on approval. The requester calls `POST /approvals/:id/credentials` once to issue and see it (reset-style, audited, never stored in plain text). | ❓     |
| D3  | Uncommitted work on `feat/admin-workspaces`                                                        | Commit it there first (with your OK), then cut `feat/approvals`, so the new branch starts clean.                                                                   | ❓     |
| D4  | `CLAUDE.md` says "academic year: Principal only"; the new rule says VP or Principal for every type | Follow the new rule (one `APPROVERS` constant) and update `CLAUDE.md` and `docs/decisions.md` to match, or keep academic year Principal-only as the one exception. | ❓     |

## 5. Phases

### Phase 0: Prepare

| Step | Work                                              | Done when                          |
| ---- | ------------------------------------------------- | ---------------------------------- |
| 0.1  | Answer D1–D3                                      | Decisions recorded here            |
| 0.2  | Commit current work (D3), create `feat/approvals` | Clean working tree on new branch   |
| 0.3  | Run the full existing suite and note the counts   | Baseline: integration + unit green |

### Phase 1: Database

| Step | Work                                                                                                                                                                                                                                                             | Done when                        |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| 1.1  | `approval_requests`: id, school_id, type (enum), payload (JSONB), summary (scope, cls, detail, docs), requested_by (membership), requester_role, status, decided_by, decided_role, decided_at, decision_note, reject_reason, applied_ref, created_at, updated_at | Prisma model + migration applies |
| 1.2  | Indexes `(school_id, status)`, `(school_id, requested_by)`                                                                                                                                                                                                       | In migration                     |
| 1.3  | RLS policies like the 3A tables                                                                                                                                                                                                                                  | RLS test passes                  |
| 1.4  | Permissions `approvals.request`, `approvals.decide`; grants: request → all staff roles, decide → VP + Principal                                                                                                                                                  | Shown in `/v1/me`                |

### Phase 2: Rules and service

| Step | Work                                                                                                                  | Done when                            |
| ---- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 2.1  | Pure function `approversFor(requesterRole)` with the `APPROVERS` constant                                             | Unit test covers every role          |
| 2.2  | Per-type payload DTOs (class-validator) for all 18 types                                                              | Bad payload = 400                    |
| 2.3  | Apply handlers: staff, non-teaching staff, student, class/section ops, academic year; approval-only for the rest (D1) | Apply runs in the decide transaction |
| 2.4  | Atomic decide, 409 with who decided, self-approval block, cancel                                                      | Service tests green                  |
| 2.5  | Audit entries for create / approve / reject / cancel (module `approvals`)                                             | Audit rows written                   |

### Phase 3: API endpoints (`/v1/schools/:schoolId/approvals`)

| Method + path                     | Who                  | Notes                                |
| --------------------------------- | -------------------- | ------------------------------------ |
| `POST /approvals`                 | `approvals.request`  | Principal's request applies directly |
| `GET /approvals?status=`          | `approvals.decide`   | VP does not see own requests         |
| `GET /approvals/mine`             | `approvals.request`  | Requester's own list                 |
| `GET /approvals/:id`              | requester or decider | Detail                               |
| `POST /approvals/:id/approve`     | `approvals.decide`   | Optional note                        |
| `POST /approvals/:id/reject`      | `approvals.decide`   | Reason required                      |
| `POST /approvals/:id/cancel`      | requester            | Pending only                         |
| `POST /approvals/:id/credentials` | requester            | Only if D2 is accepted               |

### Phase 4: Tests

| Area        | Cases                                                                                                                                                                                                                                                                                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit        | Approver rule for every requester role                                                                                                                                                                                                                                                                                                                                         |
| Integration | Admin request approved by VP; by Principal · VP and Principal at once: one wins, other 409 · self-approval blocked · VP request: VP cannot, Principal can · Principal request applies directly · reject without reason 400 · cancel by requester only, pending only · teaching / non-teaching cannot approve · approve applies; failed apply rolls back · every action audited |
| Isolation   | School A never reads or acts on school B's requests                                                                                                                                                                                                                                                                                                                            |
| Regression  | Full existing suite stays green                                                                                                                                                                                                                                                                                                                                                |

### Phase 5: App switch (`apps/staff-web`)

| Step | Work                                                                                                  | Done when                         |
| ---- | ----------------------------------------------------------------------------------------------------- | --------------------------------- |
| 5.1  | Load the Approval Center from the API (pending list for VP/Principal, "mine" for others)              | Same list on laptop and phone     |
| 5.2  | Send requests through `POST /approvals` (`reqSend`, setup changes, holiday, fee, timetable, new year) | Request visible on another device |
| 5.3  | Approve / reject / cancel call the API; show the 409 "already decided by …" as a toast                | Two-device check passes           |
| 5.4  | Remove the "teacher additions are immediate" workaround                                               | Staff created only after approval |
| 5.5  | Build, prettier, eslint, browser check (Edge + Expo Go)                                               | No errors; screens unchanged      |

### Phase 6: Finish

| Step | Work                                                                                   | Done when         |
| ---- | -------------------------------------------------------------------------------------- | ----------------- |
| 6.1  | Seed demo approvals for Sunrise (SCH0001)                                              | Seen after `seed` |
| 6.2  | `docs/api/3b-approvals.md` in the 3A style                                             | Written           |
| 6.3  | `docs/ROADMAP.md`: approvals done, section 3c limits, change log with test counts; PDF | PDF regenerated   |
| 6.4  | Short summary; no push                                                                 | Sent              |

## 6. Known limits after this slice

| Limit                                                                                                    | Plan                         |
| -------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Holiday, fee, timetable, leave, room swap, results, assignment change are approval-only (if D1 accepted) | Real apply in slices 5–7     |
| Teacher leave and room swap requests are still toasts in the app                                         | Slice 6 / 7                  |
| No push notification when a request is decided                                                           | Slice 5 (outbox + Expo push) |
