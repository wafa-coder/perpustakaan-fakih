# Security and web review, Perpustakaan Digital Dr. H. Muhammad Fakih Khusni

Source: `perpustakaan-digital-dr.-h.-muhammad-fakih-khusni.zip`, sha256 `ab0018041c78c2c240d21ca083fa37027fe74c7e6415ae24addc64f7be43feb7`.
Extracted to `/home/wafa/Proyek/perpustakaan-digital-fakih`.

## Skills used

- `security-audit`: source review and bounded local checks. The requested `/security-audit-cloudflare` is not installed on this machine, so the standard security-audit skill was used instead.
- `modern-web-guidance`: guide retrieval for image loading priority.
- `ponytail`: smallest complete changes, no new abstractions beyond what the fixes need.

## Findings fixed

1. **Auth replaced with Passport and express-session.** The original login used hand-rolled bcrypt checks plus stateless `jose` JWTs in a `Secure; SameSite=None` cookie, which was dropped over plain HTTP and could not be revoked. Login now uses `passport-local` with `bcryptjs`, and sessions are server-side via `express-session` with `session-file-store` under `server/data/sessions`. Cookie flags are chosen from `APP_URL`: `SameSite=Lax` over HTTP, `Secure; SameSite=None; Partitioned` over HTTPS.

2. **Session bound to the account.** The session stores a credential fingerprint of `password_hash|username|email`. `resolveSessionAdmin` rejects a session whose fingerprint no longer matches the stored admin, and the fingerprint is refreshed after account or password updates.

3. **No throttle on auth endpoints.** Added a bounded in-memory limiter keyed by socket address plus identity, 10 attempts per 15 minutes, applied to setup, login, account patch, and password change. The key does not read `X-Forwarded-For`.

4. **Logout had no CSRF check.** It now uses the same origin or `X-Requested-With` check as other state-changing routes, then destroys the server-side session.

5. **Development server exposed runtime data.** The Vite dev middleware now denies `data/` and the session secret while preserving Vite's default deny entries, because a custom `fs.deny` replaces them. Development binds `127.0.0.1`, production binds `0.0.0.0`.

6. **Install-time peer conflict.** `esbuild` pinned at `^0.25.0` conflicts with Vite 8.4.0, which requires `^0.27 || ^0.28`. Bumped to `^0.28.0`.

## Modern Web Guidance

Guide id `optimize-image-priority`, retrieved verbatim:

> "Elevate LCP priority: Add `fetchpriority=\"high\"` to the `<img>` element for the LCP candidate."

> "For standard below-the-fold images, `loading=\"lazy\"` is sufficient to defer the request until the user scrolls near them."

Applied `fetchPriority="high"` to the hero study image in `HomePage.tsx` and `loading="lazy"` to collection cover images in `CollectionCover.tsx`.

## Verification

- `npx tsx --test server/auth-lib.test.ts src/lib/catalog.test.ts`: 9 tests pass after removing the unused JWT helpers.
- `npm run lint` (`tsc --noEmit`): passes.
- `npm run build`: passes.
- Running `npm start`: `/`, `/api/home`, `/api/profile` return 200.
- Login with seeded admin returns a session cookie, `/api/auth/status` reports `authenticated: true`.
- After a password change, the same session stays authenticated because its credential fingerprint is refreshed. Password was restored to its original value afterwards.
- Logout returns `{"ok":true}` and the next status call reports `authenticated: false`.
- Eleven failed logins with the same identity returned ten 401 responses then a 429, verified before the Passport migration; the limiter itself is unchanged.

## Database migration

The JSON file store was replaced with MariaDB. `server/db.ts` owns the `mysql2` pool and `db/schema.sql` defines `admins`, `categories`, `collections`, and `author_profile`. `initStore()` hydrates an in-memory cache at boot and seeds initial data when all tables are empty. `saveStore()` writes the whole cache back in one transaction, so the Express route code kept its existing get/mutate/save shape. Local database: MariaDB 11 container `mariadb-fakih`, port 3307, database `perpustakaan_digital_fakih`, user `fakih`.

Verified after migration: login 200, add category 200 with the row count going 5 to 6, delete 200 with the count returning to 5. Public endpoints still return the seeded 9 collections and 5 categories from MariaDB.

## Residual risk

The uploaded-file check still trusts the filename extension, with no magic-byte validation. Uploads are exposed through `/api/uploads/...` with a fixed MIME map and `nosniff`, but a crafted file could still be mislabeled. The rate limiter is in memory and resets on restart. A password change refreshes the current session but does not revoke sessions on other devices, since sessions are keyed only by admin id. `saveStore()` rewrites all rows in one transaction, so two app instances writing at once can overwrite each other; this design needs one app instance or per-row updates. No Cloudflare-specific review was performed because that skill is unavailable. The local `SESSION_SECRET` and admin password in `.env.local` are for testing only.
