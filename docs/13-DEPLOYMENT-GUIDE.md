# Deployment Guide

## 1. Supabase project setup

1. Create a new Supabase project.
2. In the SQL editor, run `supabase/schema.sql`, then every file in
   `supabase/migrations/` **in numeric order** (0001 through 0009 as
   of the Authentication Refactor). Do not skip files — later
   migrations assume earlier ones already ran (e.g. 0006 redefines
   `record_answer` from 0003/0004, and 0009 redefines `handle_new_user`
   from 0001).
3. Under Authentication → Providers, enable Google OAuth if you want
   it (optional — email/password already works without it).
4. Under Authentication → Email, "Confirm email" can be left on or
   off — the registration flow handles both: if confirmation is
   required, the user sees a "check your email" screen; if it's off,
   they land straight on the dashboard.
5. Storage buckets, RLS policies, and Realtime replication are all
   created by the migrations — no manual Storage/Realtime setup needed.

## 2. Super admin account

There is no manual setup step anymore. The single allowed super-admin
email is hardcoded in `supabase/migrations/0009_auth_refactor_super_admin.sql`
(`handle_new_user` auto-assigns `role = 'super_admin'` the moment that
exact email registers; `enforce_single_admin` guarantees no other
account can ever hold the role). If that account already existed
before migration 0009 was applied, the same migration promotes it
automatically — no manual `UPDATE` needed.

To change which email is the super admin, edit the hardcoded value in
a **new** migration (never edit 0009 in place once it's been applied
to production) — same pattern as every other schema change in this
project.

## 3. Application hosting (Vercel or equivalent)

1. Push this repository to GitHub/GitLab.
2. Import it into Vercel (or any Next.js-compatible host).
3. Set every variable from `docs/12-ENVIRONMENT-VARIABLES.md` in the
   host's environment settings.
4. Deploy. Build command `next build`, output is the standard Next.js
   App Router build — no special configuration needed.

## 4. Post-deploy checklist

Also see `docs/14-PRODUCTION-CHECKLIST.md` for the full list. At minimum:

- [ ] Visit `/admin` while logged in as the super admin — confirm
      access. Visit it while logged in as a normal student — confirm
      you get a plain 404, not an error page.
- [ ] Register a test account and confirm it lands on the dashboard
      (or the "check your email" screen, if email confirmation is on).
- [ ] Confirm `/manifest.json`, `/robots.txt`, and `/sitemap.xml` all
      resolve (added Phase 7).
- [ ] Confirm the maintenance-mode toggle in `/admin/settings` actually
      blocks non-admin access when enabled, then turn it back off.

## 5. Updating the database later

Every future schema change ships as a new file in
`supabase/migrations/`, numbered sequentially, applied manually via
the SQL editor — this project does not use a migration-runner CLI.
Never edit a migration file that has already been applied to
production; always add a new one (see `docs/02-FOLDER-STRUCTURE.md`
§Rules and `docs/06-SECURITY-DEPLOYMENT.md` NFR-7).

## 6. Rollback

- **App code**: instant rollback to the previous deployment via your
  host (e.g. Vercel's one-click rollback).
- **Database**: migrations are additive-only by convention, so a code
  rollback never leaves the schema in an incompatible state — the
  previous app version's queries still work against the newer schema.
