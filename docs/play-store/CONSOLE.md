# Play Console text: Schoolzza for School and Schoolzza for Student

Everything to paste into Play Console for both apps (2026-12-12). Facts behind it: `HANDOFF.md`,
`AUDIT.md`, the legal pages in `apps/student-app/public/`. Push notifications are not in this build
yet: when `feat/push-notifications` is merged, apply the "After push notifications" changes below
before the AAB upload.

## Developer contact (both apps: Store settings → Store listing contact details)

| Field             | Value                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| Developer name    | Tensei Tech Private Limited (must match the Play organization account)                          |
| Email             | hr@tenseitech.com                                                                               |
| Phone             | +91 9359503874                                                                                  |
| Website           | https://tenseitech.com/                                                                         |
| Registered office | Flat No. 101, Meghranjani Apartments, Tilak Nagar, Gokulpeth, Nagpur, Maharashtra 440010, India |

## Policy URLs (both apps)

| Field                          | URL                                                             |
| ------------------------------ | --------------------------------------------------------------- |
| Privacy policy                 | https://school-erp-student-web.onrender.com/privacy-policy.html |
| Terms (listing / review note)  | https://school-erp-student-web.onrender.com/terms.html          |
| Account deletion (Data safety) | https://school-erp-student-web.onrender.com/delete-account.html |

Open each URL in a browser after the deploy; each must return the final text (Tensei Tech, hr@tenseitech.com).

## Apps

| Field         | School App                                                | Student App                                                |
| ------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| App name      | Schoolzza for School                                      | Schoolzza for Student                                      |
| Package       | `com.schoolerp.school`                                    | `com.schoolerp.student`                                    |
| Default lang. | English (India) – en-IN                                   | English (India) – en-IN                                    |
| App or game   | App                                                       | App                                                        |
| Free or paid  | Free                                                      | Free                                                       |
| Category      | Education                                                 | Education                                                  |
| Tags          | School management, Education                              | Education, Student                                         |
| App icon      | `docs/play-store/school-app-icon-512.png`                 | `docs/play-store/student-app-icon-512.png`                 |
| Feature graph | `docs/play-store/school-app-feature-graphic-1024x500.png` | `docs/play-store/student-app-feature-graphic-1024x500.png` |

## Store listing: Schoolzza for School

**Short description (max 80):**

> Attendance, timetable, approvals, notices and exams for your school staff.

**Full description:**

> Schoolzza for School is the staff app for schools that use Schoolzza. Principals, Vice
> Principals, Admins, teachers and non-teaching staff sign in with the account their school gives
> them.
>
> What you can do, by role:
>
> • Principal and Vice Principal: approve staff, students and setup changes; publish results;
> decide staff leave; publish notices and holidays; see the school's attendance and audit log.
> • Admin: set up the academic year, classes, sections and subjects; add staff and students;
> create exams; correct attendance and marks; reset passwords of staff and students.
> • Teachers: take daily and period attendance, see the weekly timetable and substitutions, give
> homework and tick completion, enter exam marks, apply for leave.
> • Non-teaching staff: see notices, holidays and apply for leave.
>
> Accounts are created by the school. The Principal signs in with a mobile number and a one-time
> code; staff sign in with the username and password their school issues. Each school's data is
> kept separate, and each person sees only what their role allows.
>
> No ads. Available in English, Hindi and Marathi.
>
> Privacy policy: https://school-erp-student-web.onrender.com/privacy-policy.html

## Store listing: Schoolzza for Student

**Short description (max 80):**

> See your attendance, timetable, homework, notices and results from your school.

**Full description:**

> Schoolzza for Student is the student app for schools that use Schoolzza. Your school creates
> your account and gives you your username and password.
>
> • Attendance: your own daily attendance.
> • Timetable: your class timetable for the week.
> • Homework: what your teachers gave and what you have completed.
> • Notices and events: school notices, holidays and events.
> • Results: your published exam results.
> • Syllabus: the chapters your school has published for each subject.
> • Maths quiz: practise offline; nothing is saved or sent.
>
> There are no ads, no chat with strangers and no sign-up: only students of a school that uses
> Schoolzza can sign in. Available in English, Hindi and Marathi.
>
> Privacy policy: https://school-erp-student-web.onrender.com/privacy-policy.html

Screenshots (both apps): 2-8 phone screenshots from the demo school, working screens only. Do not
show Fees, Community groups, other puzzles or anything marked "Coming soon" (`HANDOFF.md`).

## App content

### App access (both apps: "All or some functionality is restricted")

Re-run `pnpm --filter api run seed:playstore` first; replace `SCHxxxx` with the school code it
prints and `<password>` with the password it prints.

> School App: sign in as Principal with mobile number 9146324098 and the one-time code 123456.
> The code is fixed only for this demo number (no SMS is sent); Principals have no password.
> Other roles sign in with a username and the password below: Vice Principal SCHxxxxVP0001,
> Admin SCHxxxxA0001, Teacher SCHxxxxTS0001, Non-teaching SCHxxxxNTS0001. Password: `<password>`.
> If the app asks to set a new password, tap "Skip for now".
> Student App: username SCHxxxxS0001, password `<password>`.
> Please do not change the passwords; other reviewers use the same accounts.

### Ads

Both apps: **No, my app does not contain ads.**

### Content rating (IARC questionnaire)

Both apps: category **Reference, News, or Educational**. Answer **No** to violence, sexual content,
language, controlled substances, gambling and crude humour. User interaction: users **cannot**
interact with or message each other (Student App: no chat; School App: staff see school data only,
no open chat). No sharing of location. No digital purchases.

### Target audience and content

| App         | Age groups              | Notes                                                                                   |
| ----------- | ----------------------- | --------------------------------------------------------------------------------------- |
| School App  | 18 and over             | Staff only. Not appealing to children.                                                  |
| Student App | 5-8, 9-12, 13-15, 16-17 | Families policy applies: no ads, no ad SDKs, no advertising ID, accounts made by school |

Student App review note: "Accounts are created only by the student's school. Children cannot sign
up, there are no ads, no advertising ID and no chat with people outside the school."

### Government apps, financial features, health

Both apps: not a government app; no financial features; no health features.

### News app

Both apps: No.

### Data safety

Common answers (both apps):

- Does your app collect or share any of the required user data types? **Yes** (collects).
- Is all of the user data collected by your app encrypted in transit? **Yes**.
- Do you provide a way for users to request that their data is deleted? **Yes**:
  https://school-erp-student-web.onrender.com/delete-account.html
- Shared with third parties: **No** for every type (Render, Supabase and Expo are service providers).
- Every type below: **Collected**, **required** (not optional), processed ephemerally **No**.

| Data type                                                                               | School App | Student App | Purposes                                                            |
| --------------------------------------------------------------------------------------- | ---------- | ----------- | ------------------------------------------------------------------- |
| Personal info → Name                                                                    | Yes        | Yes         | App functionality, Account management                               |
| Personal info → Email address                                                           | Yes        | No          | App functionality, Account management                               |
| Personal info → User IDs                                                                | Yes        | Yes         | App functionality, Account management                               |
| Personal info → Address                                                                 | Yes        | Yes         | App functionality                                                   |
| Personal info → Phone number                                                            | Yes        | Yes         | App functionality, Account management                               |
| Personal info → Other info                                                              | Yes        | Yes         | App functionality (DOB, gender, admission number, guardian contact) |
| App activity → Other user content                                                       | Yes        | Yes         | App functionality (attendance, marks, homework, notices, leave)     |
| App info and performance                                                                | No         | No          | —                                                                   |
| Device or other IDs                                                                     | No         | Yes         | App functionality (EAS Update installation ID)                      |
| Location, Contacts, Messages, Photos and videos, Audio, Health, Financial, Web browsing | No         | No          | —                                                                   |

IP addresses in the security audit log: declare under **Device or other IDs** only if Play asks
for it in review; purpose "Fraud prevention, security, and compliance". The Student App profile
photo stays on the phone and is **not** collected.

### After push notifications (`feat/push-notifications`, before the AAB)

- Data safety, both apps: **Device or other IDs → Yes** (push token), purpose **App
  functionality**, not shared, required.
- Privacy policy: add the push token to section 3.5 and Firebase Cloud Messaging to section 5.2
  (the user approves the wording), then regenerate `privacy-policy.pdf`.
- Listing: add "Push notifications for new notices, homework, results, approvals and leave
  decisions" to both full descriptions.

## Release

- Track: **Internal testing** first, then **Production**. Organization account: no 14-day closed
  test needed.
- Release name: `1.0.0 (versionCode from EAS)`.
- Release notes (en-IN):

> First release of Schoolzza.
