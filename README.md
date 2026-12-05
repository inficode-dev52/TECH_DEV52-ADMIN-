# TECH_DEV52 Admin Control Center

A separate React + TypeScript + Vite administration application for TECH_DEV52. It connects to the existing `techdev52` Firebase project. It does not contain or modify the Student Website source code.

## Stack

- React 18, TypeScript, Vite
- Tailwind CSS
- Firebase Authentication
- Firebase Realtime Database
- Firebase Storage (optional; required for direct uploads)
- React Router, Recharts, Lucide React

## Local development

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Vite serves the admin application at `http://localhost:5174`.

## Firebase project

The current frontend configuration points to:

- Project ID: `techdev52`
- Auth domain: `techdev52.firebaseapp.com`
- Realtime Database: `https://techdev52-default-rtdb.asia-southeast1.firebasedatabase.app`
- Storage bucket: `techdev52.firebasestorage.app`

The Firebase web API key is public client configuration, not an admin credential. Never add service-account JSON, private keys, payment secrets, or other privileged credentials to this frontend project.

## First Super Admin setup\n\nFor the exact initial account bootstrap steps and the known project UID, see [`firebase/BOOTSTRAP_SUPER_ADMIN.txt`](firebase/BOOTSTRAP_SUPER_ADMIN.txt). Confirm the UID in Firebase Authentication before changing database data.\n

1. Create or identify the administrator account in Firebase Authentication.
2. Copy its exact Firebase Auth UID.
3. In Realtime Database, set `/admins/<UID>` to the Boolean `true` (not the string `"true"`).
4. Optionally create `/adminRoles/<UID>` as:

```json
{
  "role": "super",
  "enabled": true,
  "email": "admin@example.com"
}
```

Legacy admin UIDs with `/admins/<UID> = true` and no `/adminRoles/<UID>` record are treated as Super Admins for compatibility. A role record with `enabled: false` disables access.

## Realtime Database Rules

`firebase/build_rules.py` is the source of truth for `firebase/database.rules.json`.

Regenerate and validate the JSON:

```bash
python3 firebase/build_rules.py
python3 -m json.tool firebase/database.rules.json
```

**Important:** Publishing Realtime Database rules replaces the project's current rules. Back up the current rules first. Review the generated file against the currently deployed Student Website rules and test both applications before publishing. These rules preserve the known TECH_DEV52 data nodes and expected access patterns, but the actual deployed student source and live data have not been available for an end-to-end compatibility test in this package review.

The rules include:

- `/users`, `/admins`, `/adminRoles`
- `/publicCourses`, `/courses`, `/courseDrafts`
- `/modules`, `/lessons`, `/enrollments`, `/progress`
- `/categories`, `/announcements`, `/homepage`, `/socialLinks`
- `/testimonials`, `/siteSettings`, `/contacts`
- `/adminLogs`, `/adminReads`, `/media`, `/coupons`, `/payments`, `/refunds`

Student profile writes cannot alter their own `blocked`, `role`, `isAdmin`, or `permissions` values. Admin/support permissions are enforced by the database rules, not merely by hiding UI controls. Payment records are read-only from this browser app and must be written by a trusted server/payment integration.

## Firebase CLI deployment

The included `firebase.json` maps only the database and Storage rules. After installing Firebase CLI and signing in, deploy explicitly to the correct project:

```bash
firebase deploy --only database,storage --project techdev52
```

Do not run this until the rules have been reviewed and tested against the live Student Website. The database rules deployment replaces the current ruleset.

### Storage setup (optional)

Storage uploads require Firebase Storage to be enabled. Edit `firebase/storage.rules` and replace `REPLACE_WITH_SUPER_ADMIN_UID` with the exact UID(s) allowed to upload/delete. Add staff UIDs only if they should have media privileges. Then deploy Storage rules. Storage Rules cannot read Realtime Database roles, so this explicit UID allow-list is required. Keep the allow-list narrow.

Uploads are limited to files under 10 MB and PNG, JPEG, WebP, GIF, SVG, or PDF content types. Public read is enabled for `/media/*` because the student-facing site may display these assets. Do not upload private student documents to this public media path.

## Deploy the Admin Website

Build command: `npm run build`

Output directory: `dist`

This repository is configured for Cloudflare Workers Builds. Use build command `npm run build` and deploy command `npx wrangler deploy`. `wrangler.jsonc` serves `dist/` through the `ASSETS` binding and enables SPA fallback. Do not change the existing Student Website deployment or repository.

## Role matrix

| Section | Super Admin | Admin | Content Manager | Support Manager |
|---|---:|---:|---:|---:|
| Dashboard, notifications, profile | Yes | Yes | Yes | Yes |
| Courses, modules, lessons, categories | Yes | Yes | Yes | No |
| Homepage, social links, announcements, testimonials, media | Yes | Yes | Yes | No |
| Students, enrollments, contacts, analytics | Yes | Yes | No | Yes |
| Website settings, coupons, payments, system | Yes | Yes | No | No |
| Staff and role management | Yes | No | No | No |

The database rules are the authority. `src/lib/roles.ts` only controls the user interface.

## Behaviour and limitations

- Student account removal deletes database profile, enrollment and progress records; it does not delete the Firebase Authentication account. That requires a trusted Admin SDK environment or the Firebase Console.
- Disabling an admin staff member sets `/adminRoles/<UID>/enabled` to `false`; rules check this on protected operations.
- Admin creation uses a secondary Firebase app so the current Super Admin session is not replaced.
- Payments are not processed. The panel reads payment records; `/payments` is not client-writable. Refund entries are administrative records only and do not move money.
- Contact replies open the user's email application; the panel does not send email itself.
- Notifications are derived from current database records; no Cloud Functions are included.
- Backup/restore is limited to the content nodes selected in the System page. It intentionally excludes users, admins, enrollments and progress.
- Maintenance mode and some homepage/announcement controls only take effect on the Student Website if that website reads those fields.

## Pre-publication verification checklist

- [ ] Confirm the Firebase project ID and database URL.
- [ ] Back up the currently deployed Realtime Database rules and relevant data.
- [ ] Review the generated rules against the exact current Student Website rules/source.
- [ ] Test student registration/profile updates and confirm students cannot edit protected authorization fields.
- [ ] Test free-course enrollment, lesson access and progress writes as a student.
- [ ] Test admin login and each role with separate test accounts.
- [ ] Test block/unblock and student data removal.
- [ ] Test course/module/lesson CRUD and public course publishing.
- [ ] Test social links, homepage content, announcements and testimonials.
- [ ] Test Storage uploads only after configuring the UID allow-list.
- [ ] Run `npm run typecheck` and `npm run build` in a network-enabled environment.
- [ ] Deploy Admin Website separately and verify the Student Website remains functional.

## Verification status

This archive has had source-level fixes and JSON syntax validation applied. A complete dependency install, TypeScript check, production build, Firebase Emulator test, live Firebase CRUD test, and live Student Website regression test have **not** been completed in this environment. Treat this as a corrected release candidate, not as independently certified production software, until the checklist above passes.
\n\n## Cloudflare Worker deployment files\n\n- `wrangler.jsonc` — Worker name, static asset binding, and SPA fallback.\n- `worker.js` — serves the built static assets.\n- The old `public/_redirects` file is intentionally omitted because its redirect rule conflicted with Cloudflare's SPA asset fallback in this Worker deployment.\n