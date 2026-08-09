# Environment Variables

Every variable the platform reads, grouped by when it was introduced.
Copy `.env.example` to `.env.local` for development, and set the same
keys in your hosting provider's environment settings for production.

## Core (Phase 0)

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL. Public — safe to expose. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key. Public — RLS is the real boundary. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Server-only.** Never imported into client code — see `src/lib/supabase/admin.ts`. Used only for deleting `auth.users` rows. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical production URL (e.g. `https://alphaqudrat.com`). Used for metadata, sitemap, robots.txt. |

## Super Admin (updated by the Authentication Refactor)

There is no `SUPER_ADMIN_EMAIL` env var or manual Postgres setting
anymore. The single allowed super-admin email is hardcoded directly in
`supabase/migrations/0009_auth_refactor_super_admin.sql` (both in the
`handle_new_user` auto-assignment and the `enforce_single_admin`
guard). To change it, edit that value in a new migration — never edit
an already-applied migration file in place.

## Removed (Authentication Refactor)

Phone OTP verification was removed entirely — registration no longer
collects a phone number or requires SMS verification. `OTP_HASH_SECRET`,
`SMS_PROVIDER`, and the `TWILIO_*` variables are no longer read by any
code and have been removed from `.env.example`.

## Build-time note (Phase 7)

`next/font/google` (used in `src/app/layout.tsx` to load the platform's
Arabic typeface) fetches font metadata from `fonts.googleapis.com`
**at build time**. Your CI/build environment needs outbound internet
access to that domain — this is standard for any Next.js project using
`next/font/google` and is not specific to this app, but is worth
flagging explicitly since it will fail the build in a fully
network-isolated build environment.

## Never commit

`.env.local` is git-ignored (see `.gitignore`, added Phase 7). Never
commit a real value for `SUPABASE_SERVICE_ROLE_KEY`.
