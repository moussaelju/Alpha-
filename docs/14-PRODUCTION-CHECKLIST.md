# Production Checklist

Run through this before announcing a public launch.

## Database
- [ ] All 9 migrations applied in order (`supabase/schema.sql` through
      `0009_auth_refactor_super_admin.sql`).
- [ ] Exactly one `super_admin` row exists: `select count(*) from profiles where role = 'super_admin';` → 1.
  Assignment is automatic (hardcoded email in migration 0009) — no
  manual step required.
- [ ] RLS enabled on every table (spot-check in Supabase's Table Editor
      — every table added since Phase 0 enables it in its own migration).

## Environment
- [ ] Every variable in `docs/12-ENVIRONMENT-VARIABLES.md` set for
      production, none left as placeholder/dev values.

## Content
- [ ] At least one published section with published questions exists
      (students can't practice on an empty platform).
- [ ] `game_settings` and `chat_admin_settings` reviewed — defaults are
      reasonable but were written as starting points, not final tuning.
- [ ] Announcements, achievements, shop items, bot messages reviewed —
      all seeded with reasonable defaults (Phases 4–6) but worth a
      pass before real users see them.

## Security (see docs/06-SECURITY-DEPLOYMENT.md for the full model)
- [ ] Confirmed a non-admin account gets a plain 404 on `/admin/**`.
- [ ] Confirmed maintenance mode blocks non-admin access when enabled.
- [ ] `npm audit` reviewed — as of Phase 7, the critical Next.js
      middleware-bypass CVE (GHSA-f82v-jwr5-mffw) is patched
      (`next@14.2.35`). Remaining flagged packages are dev-tooling
      (eslint plugins) or require a Next.js 15 major-version upgrade
      not done in this pass — see `docs/08-CHANGELOG.md` Phase 7 entry.
- [ ] `xlsx` package: npm's public registry only serves up to 0.18.5;
      SheetJS publishes newer patched builds via their own CDN
      (`cdn.sheetjs.com`) per their official guidance. Not switched in
      this pass — flagged as a known follow-up.

## Performance
- [ ] `npm run build` succeeds with zero errors (verified Phase 7).
- [ ] Bundle sizes reviewed (`npm run build` output) — no single page
      should spike unexpectedly; `/admin/questions/import` was fixed
      from 123 kB → 5 kB this phase by lazy-loading xlsx/papaparse.

## PWA / SEO
- [ ] `/manifest.json`, `/robots.txt`, `/sitemap.xml` resolve.
- [ ] Icons in `public/icons/` are functional SVG placeholders — swap
      for a professionally designed icon set (PNG, multiple
      resolutions, real iOS splash screens) before a polished public
      launch. See `docs/08-CHANGELOG.md` Phase 7 entry.

## Manual smoke test (Testing section of the brief)
Walk through each of these once, logged in as a real (non-admin) test
account, then again as the super admin:
- [ ] Register → land on dashboard directly (or "check your email"
      screen if email confirmation is enabled)
- [ ] Solve a question in Practice → confirm XP/coins/streak update
- [ ] Open the Shop → purchase an item → equip it
- [ ] Send a message in Global Chat → see it appear in real time in a
      second browser/incognito session
- [ ] Check Profile, Statistics, Leaderboards, Achievements all load
      real data
- [ ] Trigger a notification (e.g. get a chat reply) → see it in the bell
- [ ] Admin: create a section + question, confirm it appears for
      students; toggle maintenance mode on/off
