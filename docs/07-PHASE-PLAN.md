# Phase Plan

Fixed order. A phase does not start until the previous one is logged in
`docs/08-CHANGELOG.md` as complete. Order may be re-prioritized by
explicit instruction, but no phase is skipped — it moves later, it
doesn't disappear.

- **Phase 0 — Foundation** *(already delivered, documented retroactively)*
  Auth, base schema + RLS, question engine, mistake file, dashboard,
  landing page, admin shell + overview.
- **Phase 1 — Sections (admin half only)** *(re-scoped below)*
  Admin sections CRUD (create, edit, delete, reorder). Public
  `/sections` browsing UI moved to Phase 2b per explicit
  reprioritization — the super admin needs content-management tools
  before there's any content worth browsing.
- **Phase 2 — Complete Admin CMS** *(reprioritized: absorbs Phase 1's
  admin half + original Phase 2 + the admin-side of original Phase 6,
  per explicit instruction — "Admin Dashboard fully completed before
  anything else")*
  Sections CRUD + reorder, question + choices editor (create/edit/
  delete/move between sections, image upload to Supabase Storage,
  explanations, difficulty, tags), bulk import (JSON/CSV/XLSX) via an
  atomic import RPC, full backup export, user management (ban/unban/
  delete), announcements CRUD, website settings + maintenance mode.
- **Phase 2b — Public Sections & Practice Access** *(superseded — folded
  into Phase 3 below per explicit instruction, not built standalone)*
- **Phase 3 — Student Experience** *(reprioritized per explicit
  instruction: absorbs Phase 2b in full, Phase 5 in full, and the
  "resume last position" part of the old Phase 7, alongside new scope
  not previously planned)*
  Public `/sections` browsing (search, filter, per-section progress via
  the new `get_section_progress` RPC); practice page upgrades (keyboard
  shortcuts, fullscreen, bookmark, flag, auto-continue from last
  unanswered question); Mistake File upgrades (search, filter, sort,
  multi-select retry, retry-all); Smart Review engine (mistakes / weak
  topics / difficulty / tags, 10/20/50/custom count); Dashboard upgrades
  (weekly/monthly chart, strongest/weakest topics, recent activity,
  quick continue, recommended review); Favorites page; global Search
  page. Community Chat, Leaderboards, and Multiplayer explicitly
  excluded from this phase per instruction — deferred to a future
  phase, not dropped.
- **Phase 4 — Statistics (dedicated page)** *(delivered — see
  `08-CHANGELOG.md` "Phase 4 — Accounts, Profile, Statistics,
  Achievements, Leaderboards")*
- **Phase 5 — Achievements** *(delivered early — see same changelog
  entry; full CRUD, category system, hidden achievements, progress
  tracking, and reward-granting all shipped)*
- **Phase 5b — Favorites & Search** *(superseded — delivered early as
  part of Phase 3, see above)*
- **Phase 6 — Admin User Management & Announcements** *(superseded —
  delivered early as part of Phase 2, see `08-CHANGELOG.md`)*
- **Phase 7 — Settings, Leaderboards, Notifications** *(re-scoped
  twice: "resume last position" shipped in Phase 3; the Profile page,
  Leaderboards, and Notification Center all shipped early in Phase 4.
  What remains here is a dedicated Settings page for daily-goal editing
  and account preferences beyond the profile customization already
  built.)*
- **Phase 8 — PWA & SEO Hardening**
  Manifest, service worker, structured data, Lighthouse pass ≥ 95.
- **Phase 9 — Hardening & Launch Readiness** *(substantially delivered
  early — see Phase 7 in `08-CHANGELOG.md`: security audit/patch,
  performance indexes, accessibility pass. Remaining: CI pipeline,
  load testing.)*
- **Phase 10 — Multiplayer** *(the last item deferred from Phase 3's
  explicit exclusions — Community Chat delivered in Phase 5, see
  `08-CHANGELOG.md`)*
  Not yet scoped in detail; awaiting direction on format (live 1v1
  question races, timed group competitions, etc.) before an
  architecture addendum is written.

Each phase's implementation and file diff is logged in
`docs/08-CHANGELOG.md` using the required format:
✔ What was completed / ✔ Files created / ✔ Files modified / ✔ Next phase.
