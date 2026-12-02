# Brand Campus School App: role folders

Each role has its own folder with an `.html`, `.css` and `.js` file. Open the `.html` file in a browser and it starts at that role's sign-in.

| Folder                | Opens on                          | Prototype sign-in                                                                           |
| --------------------- | --------------------------------- | ------------------------------------------------------------------------------------------- |
| `principal/`          | Principal sign-in (mobile number) | Mobile `9876543210`, OTP `123456`                                                           |
| `vice-principal/`     | Vice Principal sign-in            | `sch0001vp101001`                                                                           |
| `admin/`              | Admin sign-in                     | `sch0001a0111` for the existing school, `sch0001a0112` for a new school set up from scratch |
| `teaching-staff/`     | Teaching Staff sign-in            | `sch0001t0201`                                                                              |
| `non-teaching-staff/` | Non-Teaching Staff sign-in        | `sch0001s0301`                                                                              |

Usernames take any password of 6 or more characters.

## How the files relate

- Every `<role>.css` and `<role>.js` is a full copy of the app's styles and code, taken unchanged from `school-app-v2.html`. Only the `.html` differs: it picks the role's sign-in screen.
- Because each copy is complete, a change to shared behaviour (data, approvals, sign-in, common styles) has to be made in all five folders.
- Roles share data through the browser's storage. In Chrome or Edge, an Admin request shows up for the Principal when both pages are opened from this folder in the same browser. Firefox keeps storage separate for each file, so the roles don't see each other's changes there.
- Fonts load from Google Fonts, so the first load needs an internet connection. Everything else works offline.
