# Brand Campus School ERP: complete application flow (prompt)

> Copy everything below the line into an AI tool. Change only the **TASK** section at the end to say what you want made (flow diagram, documentation, test cases, demo script, and so on).

---

## CONTEXT

You are working on **Brand Campus**, a multi-school ERP for Indian schools. One platform hosts many schools. Each school's data is fully separate: every record carries a `school_id`, and the database enforces it with row-level security.

The product has three apps:

| App             | Who uses it                                                               | Technology                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Staff app**   | Principal, Vice Principal (VP), Admin, Teaching staff, Non-teaching staff | One web page (`apps/staff-web`, built from the approved design `design/school-app-v2.html`). The phone app (`apps/school-app`) shows the same page in a WebView. |
| **Student app** | Students and Parents                                                      | Expo / React Native (`apps/student-app`)                                                                                                                         |
| **Platform**    | Verifier and Super Admin, the Brand Campus team                           | API routes under `/v1/platform/...`                                                                                                                              |

The backend is a NestJS modular monolith (`apps/api`) on PostgreSQL. Every school route is `/v1/schools/:schoolId/...`. The server checks permissions, never role names.

### Who creates whom (the account chain)

```
Platform Verifier ──approves──> Principal (registers own school with mobile + OTP)
Principal ──creates──> Admin, Vice Principal          (username + temporary password)
Admin / Principal ──creates──> Teachers, Non-teaching staff, Students (username + temporary password)
Parent ──links to child──> with a link code issued by the Principal or Admin (mobile + OTP sign-in)
```

**Usernames.** The format is `SCH` + 4-digit school number + role code + 4-digit number.

- Role codes: `A` Admin, `VP` Vice Principal, `TS` Teaching staff, `NTS` Non-teaching staff, `S` Student.
- Examples: `SCH0001A0001`, `SCH0001TS0001`, `SCH0001S0001`.
- Sign-in ignores case. A username never changes.

**Temporary passwords.**

- 6 characters, chosen from characters that can't be confused (no `0 O 1 l I`).
- Shown **once**, when the account is created or reset. The creator hands it over offline.
- At first sign-in the API answers `mustChangePassword: true`. The app asks for the person's own password (10–128 characters); staff and students may skip that for now (`POST /v1/me/password/skip`) until the temporary password expires after 7 days.

---

## FLOW 1: Principal registers the school (first ever user)

**Staff app screens:** Welcome → **Get Started** → _Who is signing in?_ → **Principal**

1. **Mobile number:** a 10-digit Indian mobile number (+91). The app sends a 6-digit OTP.
   - API: `POST /v1/auth/otp/request`
2. **Verify OTP:** 6 boxes, with a 30-second resend timer.
   - API: `POST /v1/auth/otp/verify`. This signs in an existing principal, or creates the account on a number's first login.
3. **Your details:** full name, date of birth (must be 21+), gender.
4. **School location:** state → district → city → town → taluka → village, picked in order.
5. **Select school:**
   - The school list for that location shows name, board and UDISE code. Search works by name or UDISE.
   - API: `GET /v1/directory/schools?q=`
   - If the school isn't listed, tap **List Your School** and give the school name, full address and PIN code.
6. **Submit:** this creates a school verification request.
   - API: `POST /v1/me/school-verification-requests`
7. **Verification pending:** the screen shows the principal name, school, request type (existing school / new listing), status _Pending_ and submitted date.
   - The verification team calls or SMSes within 48 hours.
   - The principal can sign out; the application is saved.
8. **Platform Verifier** reviews the queue (`GET /v1/platform/school-verification-requests`) and either:
   - **Approves:** the school becomes active (or is created with the next `SCH` code), and the requester becomes its Principal. Only the first decision counts; a school that already has a principal returns 409.
   - **Rejects** with a required reason. The principal can resubmit once, as a new request that links to the rejected one.
9. **School verified** screen: **Add Admin**, **Add Principal**, then **Go to dashboard**.

**Later sign-ins:** the Principal always signs in with mobile + OTP. There is no password.

---

## FLOW 2: Principal creates the leadership team

From **Profile → Admin accounts** (Principal only, permission `staff.leadership.manage`):

- Add an **Admin** or a **Vice Principal**: name, mobile and other details.
- The app shows the new **username** and **temporary password** once. The Principal shares them with the person.
- The Principal can also reset their passwords, deactivate them, or remove them.

---

## FLOW 3: Admin signs in

**Staff app:** Welcome → Get Started → _Who is signing in?_ → **Admin**

1. **Sign in as Admin:** username (e.g. `SCH0001A0001`) + password from the Principal.
   - API: `POST /v1/auth/login`
2. **First sign-in:** the Admin is asked to replace the temporary password (`POST /v1/me/password`) and may skip that until it expires (7 days).
3. **Forgot password?** The Admin enters their username, and a reset request goes to **the Principal**. The new password is sent to the registered mobile number. There is no self-service reset.
4. Where the Admin lands:
   - **School not set up yet:** **Academic setup** opens directly, with the banner _"Academic setup is incomplete. Finish it before adding students and attendance."_
   - **School already set up:** the **Admin dashboard** opens.

The Vice Principal signs in the same way (username from the Principal). Teachers and non-teaching staff use a username from the school Admin, and their _Forgot password_ request goes to the Admin.

---

## FLOW 4: Admin does the academic setup (new school)

**Academic setup** has four steps. Each shows a tick when done.

1. **Academic year:** start and end date (e.g. 1 Apr 2026 to 31 Mar 2027).
   - Starting a **new academic year** later is an approval request that **only the Principal** can approve (the VP cannot).
2. **Working days and timings:**
   - School days (Mon–Sat) and day start/end.
   - Student timings: a default, plus optional timings per class or section. Sections follow their class timing unless given another one. Students always follow their section's timing.
   - Staff timings: who they cover, full-time or not, and hours.
3. **Classes and sections → Set up classes:**
   - The list is Nursery, LKG, UKG and Class 1–12.
   - For each class:
     - Tick the class.
     - Choose sections A–D (**+ E** adds more) and the planned students per section.
     - Choose subjects (**Select subjects** / **+ Subject**).
     - Class 11 and 12 use streams (Science, Commerce, Arts, or a custom stream), each with its own sections and subjects.
   - Classes that **already exist, or are already waiting for approval, are shown disabled** ("Already added, or waiting for approval"). This prevents duplicates.
   - **Next →** sends every selected class to the Principal as a **"New class"** approval request. The toast says _"N classes sent to the Principal for approval"_.
   - After approval, the class appears with its sections, streams, subjects and planned students.
   - Later changes are **also approval requests**: add a class, rename or change a class, delete a class (only with no students), add a section, rename a section (its students move with it), delete a section (only with no students, and the class keeps at least one).
4. **Subjects:** every class must have subjects. The screen lists classes that have none.

5. **Review & complete setup:**
   - A summary of year, working days, student and staff timings, classes and subjects.
   - It lists anything still missing.
   - **Complete setup** works only when everything is filled **and approved**.
   - The next banner is _"Next: add teachers and students"_.

---

## FLOW 5: Admin daily work and the requests it creates

**Admin tabs:** Home · Audit log · Timetable · Results · Profile

**Dashboard:**

- Tiles: Students, Teaching staff, Non-teaching staff, Pending fees.
- Quick actions: Academic Setup, Add Holidays, Notice, Attendance, Reports, Exam.
- **Profile → More:** Transfer and promotion, **My approval requests** (shows _"N waiting on Principal or VP"_).

| Admin action                        | Form                                           | Creates approval request               | Tag       |
| ----------------------------------- | ---------------------------------------------- | -------------------------------------- | --------- |
| Add student                         | Name, class, section (approved classes only)   | Student admission                      | Admission |
| Add teacher                         | Name, gender, teacher type, class and subjects | Teacher addition                       | Staff     |
| Add non-teaching staff              | Name, gender, department / designation         | Non-teaching staff addition            | Staff     |
| Change a teacher's class or subject | Teacher, new class or subject                  | Teacher assignment change              | Staff     |
| Build a section's weekly timetable  | Periods, subjects, teachers, rooms             | Timetable publication                  | Timetable |
| Fee structure per class             | Fee heads and amounts                          | Fee structure                          | Finance   |
| Add a holiday                       | Date, name                                     | New holiday                            | Holiday   |
| Start the next academic year        | New dates                                      | New academic year (**Principal only**) | Setup     |
| Any class or section change         | See Flow 4                                     | New class / change / delete            | Setup     |

Every newly added person also gets a **username + temporary password**, for staff and for students.

- API: `POST /staff` and `POST /students`. A student also gets an enrollment into a section (`POST /students/:id/enrollment`).
- Attendance correction is a **direct, audited Admin action** with a reason and old/new values. It is not an approval.

---

## FLOW 6: The approval lifecycle (Admin → Principal / VP)

```
Admin submits
   │  record saved with a "Pending" tag; "Request pending" screen shows the request ID (APR-xxxx)
   ▼
Approval Center of Principal AND Vice Principal  (either can decide; academic-year change = Principal only)
   │  filters: All · Pending · Approved · Rejected
   │  detail: type, tag, requester + role, scope (classes/sections), date, description, attachments,
   │          timeline: Submitted by … → Waiting for Principal or Vice Principal
   ▼
Approve ─────────────────────────────┐        Reject (reason required)
   │ the change is applied:          │           │ record marked Rejected,
   │ class/section created,          │           │ reason shown to the Admin in
   │ teacher/student active,         │           │ "My approval requests"
   │ timetable/results published,    │           ▼
   │ students notified               │        Admin edits and resends
   ▼                                 │        (refreshes the same pending request)
Admin sees "Approved by <name>"      │
```

**Rules:**

- Nobody can approve their own request.
- Every approval is re-checked at decision time. If it no longer fits, approval is blocked with the reason, and the approver must reject it instead. Examples:
  - _"Class 5 already exists"_
  - _"section B now has students"_
  - _"a newer version of this request was sent"_
- Only one pending request exists per record. Resending replaces the older one.
- Decisions are written to the append-only audit log.

**Who else raises requests:**

- **Teacher:** staff leave, substitution (cover) request, room swap request.
- **Vice Principal:** results publication.
- **Non-teaching staff:** leave.

**Canonical approval types (V1.2 decision C1):** `teacher_addition`, `teacher_update`, `teacher_assignment_change`, `timetable_publication`, `results_publication`, `staff_leave`, `academic_year_change` (Principal only). The prototype also keeps admission, holiday, fee-structure, room-swap and setup-change requests; these are on the roadmap.

---

## FLOW 7: What each staff role sees

| Role                   | Bottom tabs                                        | Main work                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Principal**          | Home · People · Approvals · Notices · Profile      | **Home:** totals (students, teaching, non-teaching, classes and sections); _Needs your attention_ (pending approvals, sections without attendance, staff away today, sections without a class teacher); attendance today; pass rate; notices. **More:** academic performance, staff performance, school calendar, staff leave, Admin accounts, school branding (name, logo, colours). |
| **Vice Principal**     | Today · Approvals · Classes · Cover · Profile      | Daily operations: approvals, classrooms, substitutions (cover), exam coordination, discipline records, staff coordination, staff leave                                                                                                                                                                                                                                                |
| **Admin**              | Home · Audit log · Timetable · Results · Profile   | Setup, admissions, staff records, timetable, fees, holidays, notices, attendance, reports, exams, transfer and promotion                                                                                                                                                                                                                                                              |
| **Teaching staff**     | Today · Attendance · Homework · Messages · Profile | Today's periods; mark section attendance; give homework; one-way messages to students; marks entry; my timetable; class performance (class teacher); leave; substitution requests                                                                                                                                                                                                     |
| **Non-teaching staff** | Today · Tasks · Assets · Leave · Profile           | Assigned tasks, assets, leave, own attendance (check-in / check-out), profile, internal messages                                                                                                                                                                                                                                                                                      |

---

## FLOW 8: Student app (Student and Parent)

1. **Splash → Role select:** Student or Parent.
2. **Student login:**
   - Username (e.g. `SCH0001S0001`) + password, both issued by the school Admin when the student was added.
   - **Forgot Password?** opens _Contact School Admin_. There is no self-reset.
3. **Parent login:**
   - Mobile (+91, 10 digits, starts with 6–9) → **Send OTP** → 6-digit OTP. There is no password.
   - An unknown number shows _"No account found for this number. Please contact your school."_
   - A parent is linked to a child with a **link code** issued by the Principal or Admin. The link becomes active at once.
   - One parent can switch between several children, even at different schools.
4. **Complete profile** (students only, once after first login, never blocks):
   - School fields are read-only ("Verified by School").
   - Only height and blood group can be edited.
   - Skip / Save / Back all go to Home.
5. **Home:**
   - School header, greeting, bell, hero card.
   - 7 tiles: **Time Table, Homework, Attendance, Exams, Results, Syllabus, Notices**.
   - A School Notices card.
6. **Tabs:** Home · Academic · Messages · Profile. Fees is out of V1 and hidden.

**Where student data comes from:**

| Student sees                                   | Comes from                                                                                               |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Class and section                              | Admin admission + enrollment (after approval)                                                            |
| Timetable                                      | Admin's timetable, after the Principal / VP approves _Timetable publication_                             |
| Attendance                                     | Teacher marks the section daily (Admin can correct it, with an audit trail)                              |
| Homework                                       | Teacher posts it (completion tracking only)                                                              |
| Exams / results (unit test, mid term, end sem) | Exam schedule from Admin / VP; marks from teachers; visible only after _Results publication_ is approved |
| Notices / messages                             | Principal, Admin or teachers (one-way; students can't reply)                                             |

A student who is admitted but not yet enrolled sees only their profile and school-wide messages.

---

## END-TO-END STORY (one line per step)

1. The Principal registers with mobile + OTP and claims or lists the school. The Verifier approves it, and the school goes live.
2. The Principal creates the Admin (and VP) accounts and shares the username and temporary password.
3. The Admin signs in, changes the password, and completes Academic setup. Every class and section is sent for approval. The Principal approves, and the classes become active.
4. The Admin adds teachers, non-teaching staff and students. Each addition is approved by the Principal or VP, and each person gets a username and temporary password.
5. The Admin builds timetables, fees and holidays and sends them for approval. Once approved, they are published.
6. Teachers mark attendance, give homework and enter marks. The VP or Admin sends results for publication, and the Principal or VP approves them.
7. Students sign in to the Student app (parents with OTP + link code) and see timetable, attendance, homework, results and notices.

---

## CURRENT BUILD STATUS (be accurate about this)

**Live on the API today:**

- Principal OTP sign-in, registration and verification
- Username / password sign-in, sessions and refresh, password change
- Academic years, timings, classes, sections and subjects
- Staff, designations, students and enrollments
- Admin and VP accounts, password resets

**Still the design's sample data** (the backend slice is not built yet):

- Approvals engine: an addition shows "Request pending", but the record already exists
- Setup-wizard writes and setup-change approvals
- Attendance, notices, homework, timetable, exams and results
- Holidays, leave, tasks and assets
- Messages, fees and notifications
- The whole Student app (mock data, no real sign-in yet)

**Demo sign-ins:**

- Seeded API: `SCH0001A0001`, `SCH0001VP0001`, `SCH0001TS0001`, `SCH0001NTS0001` with the seed demo password. Principal: mobile `9000010101`, OTP `999999`.
- Design prototype (API off):
  - Admin `sch0001a0111` is a school that is already set up.
  - Admin `sch0001a0112` is a **new school with no classes**, so Set up classes lets you pick Class 1–12.
  - Any password of 6+ characters works.

---

## TASK

<!-- Replace this with what you want, for example: -->

Using only the flow above, create **[a role-wise flowchart (Mermaid) / a user manual / end-to-end test cases / a client demo script]**.

- Cover every role and every approval step.
- Keep the screen names and button labels exactly as written above.
- Clearly mark what is live and what is still sample data.
- Do not invent features that are not listed here.
