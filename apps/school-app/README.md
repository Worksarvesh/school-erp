# school-app (staff app for phones)

An Expo app that shows the staff web app, `apps/staff-web` (built from `design/school-app-v2.html`), in a full-screen WebView, so phone and web show the same UI. There is no separate mobile UI. The earlier React Native screens were removed; they are in git under the tag `before-v2-switch`.

## Run (PowerShell)

```powershell
pnpm --filter api run start:dev
pnpm --filter staff-web run start
$env:EXPO_PUBLIC_STAFF_WEB_URL = "http://<your PC's Wi-Fi IP>:5180"   # for a phone on the same Wi-Fi
pnpm --filter school-app start
```

If `EXPO_PUBLIC_STAFF_WEB_URL` isn't set, a development build uses:

- `http://10.0.2.2:5180` on the Android emulator, which reaches the PC;
- `http://localhost:5180` elsewhere.

Preview and production builds (`EAS_BUILD_PROFILE=preview|production`, or any `NODE_ENV=production` bundle such as `expo export`) need the deployed `https://` address: `app.config.js` refuses the build without one, and a release build without it refuses to start.

## What the app adds around the page

- **Stays signed in after the app is closed.** The page reports `{refresh token, role}` whenever its session changes, and the app keeps it in `expo-secure-store`. Before the page loads, the app puts the session back, so the page opens on the role's home. It is put back only into the exact staff web origin (scheme, host and port; `src/navigation.ts`), and only that origin may save or clear it. Signing out, or a session the server refuses, clears it.
- **Status bar** matches the design's header colour.
- **Android back button** goes back in the page's history.
- **Navigation** (`src/navigation.ts`, tests in `navigation.test.mjs`, `pnpm --filter school-app test`): only the staff web origin loads inside the app. Other http(s) sites (WhatsApp `wa.me`, Telegram, other sites) open in the phone's browser. Every other scheme is refused, including `data:`, `file:`, `intent:`, `tel:`, `mailto:` and `sms:` (security hardening H2, 2026-12-08). File access and mixed content are off.
- **Connection screen:** if the page can't be reached, the app shows a message with a "Try again" button.
