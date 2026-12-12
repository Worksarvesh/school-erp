# Student App (V1.2)

Expo Router app for students. V1 has only the Student role: there is no parent sign-in (decided
2026-12-08; see `docs/decisions.md` "Parent login out of V1"). **Sign-in, Home's header, Profile and
Syllabus use the real API** (`docs/api/student-auth.md`); the other screens still show mock data
behind one flag (see "Real API and mock data" below). Shared design system and auth plumbing come
from the workspace packages:

- `@school-erp/ui`: theme (`ThemeProvider`, `useTheme`), `Screen`, `Header`, `Button`, `Input`, `Card`, `Badge`, `Avatar`, `StateView`.
- `@school-erp/mobile-core`: `useAuthStore` (the root layout guard reads it), `SecureStorage`
  (tokens), `apiClient` (adds the access token, refreshes it once on a 401, signs out when the
  refresh fails).
- Icons: `lucide-react-native`.

## Run it (Windows PowerShell, from the repo root)

```powershell
pnpm install
pnpm --filter student-app start
pnpm --filter student-app android
pnpm --filter student-app typecheck
```

Press `a` in the Expo terminal for Android or scan the QR code with Expo Go.

The API address comes from `EXPO_PUBLIC_API_URL`; a development build falls back to
`http://localhost:3000` (a phone needs the PC's LAN address instead, e.g.
`$env:EXPO_PUBLIC_API_URL = "http://192.168.1.10:3000"`). A release build refuses to start without
an `https://` address. The API allows the Expo web dev server (`http://localhost:8081`) in
development.

`apps/student-app/.env.local` (gitignored by the root `.env.*` rule, never committed) holds
`EXPO_PUBLIC_API_URL=http://localhost:3000`, which Expo loads on start, so the local API is used
without setting the variable in every terminal. Without the variable (delete or rename the file)
the app runs in **sample-data mode**: no sign-in, and Home, Profile and Syllabus show the sample
student (`src/mock/account.ts`, `src/mock/syllabus.ts`). With it, sign-in is required and those
screens read the API.

## Flow (V1.2 spec)

1. Splash -> Login (there is no role select: V1 has only students).
2. Login (`src/features/auth/screens/StudentLoginScreen.tsx`): username (e.g. `sch0001s0001`) +
   password with Show/Hide (`POST /v1/auth/login`). A temporary password opens **Set a new
   password** (`(auth)/change-password`) first; the session is stored after the change, or after
   "Skip for now" while the temporary password has not expired (7 days; Home then shows a
   reminder). There is no password change from Profile: only the school Admin resets it.
   "Forgot Password?" opens Contact School Admin. A staff account is refused ("This app is for
   students"): its server session is ended and nothing is stored.
3. The language picked on the sign-in screen is saved to the account after sign-in; otherwise the
   account's saved language is applied.
4. Profile completion never blocks Home. Shown once after a student's first login; Skip, Save and
   Back all go to Home. School fields come from the student's record (read-only); what the
   student types is kept on the device only.
5. Home (layout of commit 6e5e646): school header, greeting, date and class, bell, the "Ready to
   Learn" hero card, the tiles (Time Table, Home Work, Attendance, Assignments, Syllabus, Puzzle,
   Exam) and the School Notices card.
6. Profile: the school record, including the guardian's name, mobile and relation (contact data
   the school saved; the guardian has no account).
7. Tabs: Home, Community, Fees, Profile (one `TABS` constant in `app/(tabs)/_layout.tsx`).
   Community and Fees are on for V1 testing (`src/config/features.ts`) and show mock data.

## Navigation and guard

`app/_layout.tsx` guards every route with `useAuthStore`:

- Signed out, outside `(auth)` -> `/(auth)/splash`.
- Signed in, still in `(auth)` -> `/(onboarding)/complete-profile` until this student has seen the
  profile prompt once on this device (kept per student), then `/(tabs)` (`landingRouteAfterSignIn` in `src/state/session.ts`).

| Group          | Routes                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `(auth)`       | `splash`, `login`, `change-password`, `contact-admin`                                                                 |
| `(onboarding)` | `complete-profile`                                                                                                    |
| `(tabs)`       | `index` (Home), `academic`, `messages`, `profile` (`fees` kept on disk, hidden)                                       |
| root stack     | `timetable`, `attendance`, `homework`, `examinations`, `examinations/results`, `syllabus`, `notices`, `notifications` |

Route files are one-line re-exports; screens live in `src/features/<feature>/screens`.

## Real API and mock data

**On the API** (`src/api/studentApi.ts`, hooks in `src/api/account.ts`):

| Screen                       | API                                                                   |
| ---------------------------- | --------------------------------------------------------------------- |
| Sign-in, new password        | `/v1/auth/login`, `/v1/me/password`, `/v1/me/password/skip`           |
| Language pick                | `GET /v1/me`, `PATCH /v1/me/preferences`                              |
| Home header                  | `GET /v1/me/student`                                                  |
| Profile (school record)      | the same                                                              |
| Syllabus (all three screens) | `GET /v1/schools/:schoolId/my-syllabi`                                |
| School Notices (+ detail)    | `GET /v1/schools/:schoolId/notices` (everyone, students, own section) |
| Home Work (+ mark done)      | `GET .../homework/mine`, `POST .../homework/:id/done`                 |
| Attendance                   | `GET .../attendance/my`                                               |
| Time Table                   | `GET .../timetable/mine`                                              |
| Exam Results                 | `GET .../exams/my-results` (published exams only)                     |
| Sign out                     | `POST /v1/auth/logout`, then the device forgets the tokens and cache  |

**Still mock**, behind the one flag `USE_MOCK_DATA_FOR_UNWIRED_SCREENS` in
`src/config/mock-data.ts` (`true`: sample data as before; `false`: these routes show "Coming
soon"): Notifications, the Academic tab's cards, and Home's unread badge. With the API, the exam
timetable and unit tests are empty (exams have no dates yet). The data layer for the API screens is
`src/core/api/student-data.ts` (sample data without `EXPO_PUBLIC_API_URL`). The fields a student
edits in Profile (height, contact, safety) are kept on the device only; there is no API for them yet.

Sample data: `src/mock/*` and `src/core/mocks/*` (the screens above); `src/mock/account.ts` and
`src/mock/syllabus.ts` are the API-shaped answers the tests use.

To see the flow from the start again, sign out from the Profile tab. To see the profile prompt
again, clear the app's storage (Android: Settings -> Apps -> Expo Go -> Storage -> Clear data).

## Kept but not linked

`src/features/dashboard/screens/DashboardScreen.tsx`, `src/features/communication/screens/MessagesScreen.tsx`,
`src/features/onboarding/screens/MandatoryOnboardingScreen.tsx`, `src/features/auth/screens/LoginScreen.tsx`,
`src/features/auth/screens/ForgotPasswordModal.tsx` (+ `app/forgot-password-modal.tsx`),
`src/features/fees/screens/FeesScreen.tsx` (+ `app/(tabs)/fees.tsx`, hidden with `href: null`).

## Tests

```powershell
pnpm --filter student-app test
```

Jest (`jest-expo`, `@testing-library/react-native`). `jest.setup.ts` replaces `@/api/studentApi`
with the sample answers in `src/mock/account.ts` and `src/mock/syllabus.ts`; a test overrides one
call with `jest.mocked(studentApi.x).mockRejectedValueOnce(...)`. `src/test-utils.tsx` gives each
render its own query cache.
