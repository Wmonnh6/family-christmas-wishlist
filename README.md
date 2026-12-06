# 🎄 Family Christmas

A private Secret Santa and wishlist web app for a small family group.

---

## 📖 Table of Contents

1. [What the App Does](#-what-the-app-does)
2. [Tech Stack](#-tech-stack)
3. [Project Structure](#-project-structure)
4. [How the App Works](#-how-the-app-works)
5. [Firebase Overview](#-firebase-overview)
6. [Firestore Data Model](#-firestore-data-model)
7. [How to Access Firebase](#-how-to-access-firebase)
8. [How to Add or Remove Users](#-how-to-add-or-remove-users)
9. [How to Manage Partners](#-how-to-manage-partners)
10. [How to Run and Reset the Draw](#-how-to-run-and-reset-the-draw)
11. [How to Deploy Changes](#-how-to-deploy-changes)
12. [Security Rules](#-security-rules)
13. [Troubleshooting](#-troubleshooting)

---

## 🎁 What the App Does

Family Christmas is a single-page web app that lets a family group:

- **Log in** with an email and password.
- **Maintain a personal wishlist** — add, edit, and delete gift entries, each with a title, optional product link, and optional description.
- **View everyone else's wishlist** — read-only, so you can see what people want.
- **Set a partner** — couples are linked so the Secret Santa draw never pairs partners together.
- **Run a Secret Santa draw** — the admin assigns every person exactly one other person to shop for, respecting: no self-draws, no partner pairs, and (as a soft preference) no reciprocal pairs and no repeats from the previous year.
- **See who they're shopping for** — displayed on the wishlist page and the draw page, with a one-click button to jump to that person's wishlist.
- **Switch between light and dark theme.**

Only one account (the admin) can run or reset the draw. Everyone else sees their assignment once the admin has run it.

---

## 🛠 Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **Hosting** | GitHub Pages | Static file hosting. Serves `index.html`, CSS, and JS over HTTPS. |
| **Frontend** | Vanilla HTML, CSS, JavaScript (ES modules) | No build step, no framework, no npm. |
| **Authentication** | Firebase Authentication | Email/password sign-in, password reset, email change verification. |
| **Database** | Cloud Firestore | NoSQL document database. Free Spark plan is sufficient. |
| **Email** | Firebase Auth's built-in email delivery | Used for password resets and email-change verification. |

### Why this stack

- **No backend server** — GitHub Pages is static-only; Firebase provides the backend as a service.
- **No build tooling** — the browser loads ES modules directly from a CDN (`gstatic.com`). Edits go live by pushing to GitHub.
- **Free** — Firebase Spark plan covers this app's usage by a wide margin (1 GiB storage, 50k reads/day, 20k writes/day).

---

## 📁 Project Structure

family-christmas/
├── index.html # Single page; contains all view containers
├── README.md # This file
├── css/
│ └── style.css # All styles (light + dark mode, mobile)
└── js/
├── firebase.js # Firebase init; exports auth and db
├── main.js # Entry point; wires everything together
├── auth.js # Login form + auth state listener
├── passwordReset.js # Sends Firebase password reset email
├── userList.js # Renders the hamburger menu (user list)
├── wishlistData.js # Wishlist CRUD (Firestore reads/writes)
├── wishlistUI.js # Renders own wishlist (view + edit modes)
├── viewWishList.js # Renders another user's wishlist (read-only)
├── profile.js # Profile data ops (name, partner, email, password)
├── profileUI.js # Renders profile page + wires its buttons
├── settingsUI.js # Theme load/save
├── draw.js # Draw year, matching algorithm, run/clear/reset
└── drawUI.js # Renders draw page + admin buttons


### File responsibilities

Each JS file has a single concern:

- **`firebase.js`** — the only place Firebase is initialized. Everything else imports `auth` and `db` from here.
- **`main.js`** — the only file that wires modules together. It listens for clicks and calls into the other modules.
- **`*Data.js` / `*.js` (data)** — pure Firestore reads/writes, no DOM.
- **`*UI.js`** — pure DOM rendering, calls data functions.

This separation means you can change how something *looks* (UI file) without touching how it's *stored* (data file), and vice versa.

---

## ⚙️ How the App Works

### Login flow

1. User enters email/password on `#login-section`.
2. `auth.js` calls Firebase `signInWithEmailAndPassword`.
3. On success, Firebase fires `onAuthStateChanged`, which:
   - Hides the login section, shows the header and main section.
   - Calls `handleLogin(user)` in `main.js`.
4. `handleLogin` reads the user's Firestore document, creates one if missing, renders the wishlist, renders the hamburger menu, applies the saved theme, and updates the "shopping for" banner.

### Views

All views live inside `#main-section`. Exactly one is visible at a time; the rest carry the `.hidden` class:

| View | ID | Shown when |
|---|---|---|
| My wishlist | `#my-wishlist-view` | Default after login, or hamburger → My Wishlist |
| Other user's wishlist | `#other-wishlist-view` | Hamburger → any other user's name |
| Draw page | `#draw-view` | Hamburger → Draw Person |
| Profile | `#profile-view` | Profile dropdown → Profile |
| Settings | `#settings-view` | Profile dropdown → Settings |

Navigation is handled by `onSelectUser`, `onSelectDraw`, and the menu-profile/menu-settings handlers in `main.js`. Each one hides all views and shows the target one.

### Header

- **Left:** hamburger button (`#user-menu-btn`) — opens the user list.
- **Right:** profile link (`#profile-link`) — shows the user's display name (or email if no name is set) and opens the profile dropdown.
- **Below:** the "Christmas Wishlist" title.

Both dropdowns close when you click outside them (handled by a single `document.addEventListener('click', ...)` in `main.js`).

### The Secret Santa draw

The draw is **admin-only** (only the UID in `draw.js`'s `ADMIN_UID` constant and in the security rules can run it). It works like this:

1. Admin clicks **Run Draw** on the draw page.
2. `draw.js` reads all users, builds a constraint graph (no self, no partner), and runs a randomized backtracking matcher up to 30 times.
3. Each candidate matching is scored by how many reciprocal pairs (2-cycles) it contains. The best one (fewest 2-cycles) is kept. It also prefers to avoid repeating last year's assignments.
4. If no valid full matching exists, it throws `NO_VALID_MATCHING` and nothing is written.
5. Otherwise, it writes all assignments to Firestore in **one batch**, plus a `history/{year}` document recording who drew whom.

**Clear All Draws** wipes everyone's draw fields but keeps the year. **Reset All Draws & Roll Year** wipes the fields and increments `config/draw.year`.

---

## 🔥 Firebase Overview

Firebase is Google's backend-as-a-service. This app uses three parts of it:

### Firebase Authentication

- Manages user accounts (email + password).
- Issues the `uid` (a unique string) that every other part of the app uses to identify the user.
- Sends password reset emails and email-change verification emails.
- Handles the login session; `onAuthStateChanged` fires on login, logout, and page reload.

### Cloud Firestore

- A NoSQL document database. Data is organized as **collections** → **documents** → **fields**.
- Each document has a string ID and a set of fields (strings, numbers, booleans, arrays, maps).
- The app reads and writes it directly from the browser via the Firebase Web SDK.
- **Security rules** (configured in the Firebase console) decide who can read/write what.

### Firebase Hosting

- **Not used.** This app uses GitHub Pages for hosting. Firebase Hosting is an alternative that this project does not rely on. You can ignore it entirely.

---

## 🗄 Firestore Data Model

The database has five top-level collections.

### `users/{uid}`

One document per user. Document ID = the user's Firebase Auth UID.

| Field | Type | Purpose |
|---|---|---|
| `name` | string | Display name. Empty string if not set. |
| `email` | string | Cached email. Backfilled on login if missing. |
| `partnerUid` | string | UID of this user's partner, or `''`. Bidirectional. |
| `drawnUid` | string | UID of the person this user is shopping for (set by the draw). |
| `drawnBy` | string | UID of the person shopping for this user (set by the draw). |
| `drawYear` | number | The year the draw was run. Used to detect stale draws. |
| `theme` | string | `'light'` or `'dark'`. |

### `wishlists/{uid}`

One document per user. Document ID = UID.

| Field | Type | Purpose |
|---|---|---|
| `items` | array | Each element: `{ title, link, description }` |

### `purchases/{ownerId}`

Reserved for the future check-off feature. Document ID = the wishlist owner's UID.

| Field | Type | Purpose |
|---|---|---|
| `buyerUid` | string | Who is buying an item (planned). |
| `itemIndices` | array | Which items are claimed (planned). |

### `history/{year}`

One document per completed draw year.

| Field | Type | Purpose |
|---|---|---|
| `assignments` | map | `{ drawerUid: draweeUid }` for every participant. |

### `config/draw`

A single configuration document.

| Field | Type | Purpose |
|---|---|---|
| `year` | number | The current draw year. Changing this invalidates everyone's draw and allows a fresh draw. |

---

## 🔑 How to Access Firebase

### Open the Firebase console

1. Go to **https://console.firebase.google.com/**.
2. Sign in with the Google account that owns the project.
3. Select the **family-christmas** project (project ID `family-christmas-477b2`).

### View the database

1. In the left sidebar, click **Firestore Database**.
2. You'll see the **Data** tab with the five collections listed.
3. Click any collection to see its documents. Click a document to see its fields.
4. To edit a field, click it, change the value, and press Enter. Changes save immediately.

### View authentication users

1. In the left sidebar, click **Authentication**.
2. The **Users** tab lists every account: email, UID, last sign-in, and status.
3. The **UID** column is the key you need when creating or matching a `users/{uid}` document.

### Edit security rules

1. In the left sidebar, click **Firestore Database**.
2. Click the **Rules** tab.
3. Edit the rules text and click **Publish**. Changes take effect within seconds.
4. The **Rules Playground** tab lets you simulate a read/write to test a rule before publishing.

### Manage authorized domains

1. Click **Authentication** → **Settings** → **Authorized domains**.
2. `localhost` is there by default (for local testing).
3. Your GitHub Pages domain (`yourusername.github.io`) must be listed here, or login will fail on the live site.

### Configure email templates

1. Click **Authentication** → **Templates**.
2. Edit the password reset and email verification templates (sender name, subject, body).
3. Optionally customize the action URL to point to your own domain instead of Firebase's default page.

---

## 👥 How to Add or Remove Users

### Add a user

**Step 1 — Create the login account:**

1. Firebase console → **Authentication** → **Users**.
2. Click **Add user**.
3. Enter the person's email and a temporary password.
4. Click **Add user**.
5. **Copy the UID** shown in the user list—you'll need it in the next step.

**Step 2 — Create their Firestore document:**

1. Firebase console → **Firestore Database** → **Data**.
2. Open the `users` collection.
3. Click **Add document**.
4. Set the **Document ID** to the UID you copied.
5. Add these fields:
   - `name` (string) — their display name, or `''` to default to email.
   - `email` (string) — their email.
   - `partnerUid` (string) — their partner's UID, or `''`.
   - `drawnUid` (string) — `''`
   - `drawnBy` (string) — `''`
   - `drawYear` (number) — leave empty (do not set to 0).
6. Click **Save**.

**Step 3 — Create their wishlist document:**

1. Open the `wishlists` collection.
2. Click **Add document**.
3. Set the **Document ID** to the same UID.
4. Add one field: `items` (array), leave it empty.
5. Click **Save**.

Alternatively, the wishlist is created automatically the first time the user logs in and opens their wishlist (the app calls `ensureWishlist`), so Step 3 is optional.

**Step 4 — Tell the user their credentials.** They should log in and change their password via Profile → Change Password, or via the Forgot Password flow.

### Remove a user

**Step 1 — Delete the login account:**

1. Firebase console → **Authentication** → **Users**.
2. Find the user, click the three-dot menu, and choose **Delete account**.

**Step 2 — Delete their Firestore documents:**

1. Firestore → `users` → open their document → three-dot menu → **Delete document**.
2. Firestore → `wishlists` → same.
3. If they have a partner, edit the partner's `users` document and clear `partnerUid`.

**Step 3 — Optionally clean up draw references:**

If a draw was run and the removed user was in it, other users' `drawnUid`/`drawnBy` may still point to the deleted UID. Use **Clear All Draws** on the draw page and re-run the draw.

---

## 💑 How to Manage Partners

Partners are stored in the `users/{uid}.partnerUid` field and must be **bidirectional**: if A's `partnerUid` is B, then B's `partnerUid` must be A.

### Set partners through the app (recommended)

1. Log in as one person in the couple.
2. Profile → Partner → select the other person → Save Partner.
3. The app writes both documents in one batch, so both sides are set at once.
4. If the other person already has a partner, the save is blocked (the security rules prevent overwriting existing pairings).

### Set partners in the Firebase console

1. Firestore → `users` → open person A's document.
2. Edit `partnerUid`, paste person B's UID, save.
3. Open person B's document, edit `partnerUid`, paste person A's UID, save.

Both sides must be set, or the partner exclusion in the draw won't work correctly.

### Remove a partner pairing

Through the app: Profile → Partner → **— No partner —** → Save Partner. This clears both documents.

---

## 🎲 How to Run and Reset the Draw

### Prerequisites

- All users exist in `users` with valid `name`/`email`.
- All partner pairings are set and bidirectional (or left empty for uncoupled people).
- `config/draw.year` is set to the current year (e.g., `2026`).
- No one has a stale draw: all `drawnUid`/`drawnBy`/`drawYear` fields are empty.

### Run the draw

1. Log in as the admin account (the UID in `ADMIN_UID`).
2. Hamburger menu → **Draw Person**.
3. Verify the current year is correct.
4. Click **Run Draw**.
5. On success: the page shows your assignment, the progress line reads "N of N assigned this year," and `history/{year}` is written.
6. Everyone else sees their assignment when they open the app.

### Re-run within the same year (testing or corrections)

1. Draw page → **Clear All Draws (keep year)**. Confirm the dialog.
2. This wipes all users' draw fields but leaves `history/{year}` and the year unchanged.
3. Click **Run Draw** again.

### Reset for a new year

1. Draw page → scroll to the **Danger zone**.
2. Click **Reset All Draws & Roll Year**. Confirm the dialog.
3. This clears all draw fields and increments `config/draw.year` by 1.
4. Everyone can now draw fresh for the new year. The old year's `history` is preserved for the avoidance logic.

### Test the reset safely

The reset is fully reversible:

1. Note the current year in `config/draw`.
2. Click **Reset All Draws & Roll Year**.
3. Verify the year incremented and users were cleared.
4. Open `config/draw` in the Firestore console and set `year` back to the original value.
5. Reload the app—you're back to the original state, with users cleared and ready to draw for the real year.

No history documents are created unless you click Run Draw, so a reset-only test leaves no residue.

---

## 🚀 How to Deploy Changes

1. Make changes locally in VS Code.
2. Test with **Live Server** (right-click `index.html` → Open with Live Server).
3. In VS Code's Source Control panel:
   - Stage the changed files.
   - Enter a commit message.
   - Click **Commit**.
   - Click **Sync Changes** (or run `git push` in the terminal).
4. GitHub Pages rebuilds automatically. It takes 1–2 minutes.
5. Hard-refresh the live site (`Ctrl+Shift+R`) to bypass the cache.

If push fails with an authentication error, clear cached credentials in Windows Credential Manager (or macOS Keychain), then push again and re-authenticate.

---

## 🔒 Security Rules

The full rules are in the Firebase console under Firestore → Rules. Here's what each block enforces:

### `users`
- **Read:** any logged-in user.
- **Self-update:** you can edit your own document (name, email, theme).
- **Partner update:** any logged-in user can set `partnerUid`, but only if the target has no partner yet **or** the write is clearing it. This prevents "stealing" someone who's already paired.
- **Admin draw update:** only the admin UID can write `drawnUid`, `drawnBy`, `drawYear`.
- **Create:** any logged-in user (their own document is created on first login).

### `wishlists`
- **Read:** any logged-in user (so everyone can view everyone's list).
- **Write:** only the owner.

### `purchases`
- **Read:** any logged-in user (reserved for the future check-off feature).
- **Write:** only the person who drew the list's owner.

### `history`
- **Read:** any logged-in user.
- **Write:** admin only.

### `config`
- **Read:** any logged-in user.
- **Write:** admin only.

The admin UID appears in three places in the rules (`users` draw fields, `history`, `config`). If the admin account ever changes, update it in **all three places** and in `draw.js`'s `ADMIN_UID` constant.

---

## 🔧 Troubleshooting

### Login doesn't work on the live site but works locally
Your GitHub Pages domain isn't in Firebase's authorized domains. Add it: Authentication → Settings → Authorized domains.

### "Missing or insufficient permissions" when saving
The security rules are rejecting the write. Common causes:
- Saving a partner on someone who already has one (blocked by design).
- Trying to write draw fields from a non-admin account.
- Rules were edited and not published.

### The draw throws "No valid matching"
No perfect assignment exists with the current constraints. Check:
- Every user has the correct `partnerUid` set (and it's bidirectional).
- The number of participants and couples is compatible (with many couples and few independent people, a valid matching may not exist).
- No stale `drawnUid`/`drawYear` fields are blocking candidates (run Clear All Draws first).

### "Already drawn this year"
A draw was already run for the current year. Use **Clear All Draws** to re-run within the year, or **Reset & Roll Year** for a new year.

### Users see the wrong assignment or duplicates
This was a historical bug caused by writing the same Firestore document twice in one batch. It's fixed in the current `draw.js` (each document is written exactly once, with a sanity check before the write). If you see it again, Clear All Draws and re-run.

### Password reset email never arrives
Check the spam folder. Firebase sends from `noreply@<project>.firebaseapp.com`. If it's still missing, confirm the email is registered in Authentication → Users. Firebase returns success regardless of whether the email exists (a privacy feature).

### Email change doesn't take effect
`verifyBeforeUpdateEmail` requires the user to click the link in the verification email sent to the **new** address. Until then, `auth.currentUser.email` remains the old one. Also, sensitive operations like this may require a recent login; if you get `auth/requires-recent-login`, log out and back in first.

### Theme resets after logout
The theme is stored in `users/{uid}.theme` and applied by `applySavedTheme` on login. If it's not persisting, check that the save call in `settingsUI.js` is reaching Firestore (the user document should show the `theme` field).

### Live Server shows a blank page
Open DevTools → Console. The most common causes are a 404 on a JS file (wrong path or filename case) or a syntax error that halts module loading. GitHub Pages is case-sensitive; ensure filenames match imports exactly.

---

*Last updated: 2026. Maintained by the project owner (admin account).*
