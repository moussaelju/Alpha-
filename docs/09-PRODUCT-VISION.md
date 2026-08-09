# Product Vision & Goals

## 1. Product Vision

Alpha.Qudrat is the practice platform Qudrat students actually want to
open every day — not because it feels like homework, but because it
feels premium, gets out of the way, and remembers exactly where they're
weak. In three years, "practice with Alpha" should be the default habit
inside the Alpha Telegram community and beyond it, on the strength of
product quality alone — not affiliation with any official body, which
we explicitly are not.

## 2. Business Goals

- **BG-1 — Adoption**: Convert Alpha Telegram community members into
  registered, returning users. Target: 100k+ registered accounts,
  scaling toward the 500k-student ceiling this architecture is built
  for.
- **BG-2 — Retention over acquisition**: A student who forms a daily
  streak is worth more than ten who sign up once. Daily Goal + Streak +
  Mistake File exist specifically to drive return visits, not just
  first sessions.
- **BG-3 — Trust and legitimacy through quality**: Since the platform
  has no official affiliation, product polish (design, correctness of
  explanations, reliability) is the entire trust mechanism. A visibly
  "premium" product (Apple/Porsche-tier execution per the design brief)
  is a business requirement, not decoration.
- **BG-4 — Sustainable content pipeline**: Content comes from the
  community; the admin bulk-import tooling (CSV/Excel/JSON) is a
  business-critical feature, not a nice-to-have — it's what lets one
  super admin keep the question bank growing without becoming a
  bottleneck.
- **BG-5 — Zero-cost-of-scale architecture**: Stateless hosting +
  managed Postgres (Supabase) so growth from 1k to 500k students is a
  scaling/pricing conversation, not a re-architecture.

## 3. Technical Goals

- **TG-1 — Lighthouse ≥ 95** across Performance/SEO/Accessibility/Best
  Practices on the landing page and dashboard (NFR-1, restated here as
  a technical goal owners are held to).
- **TG-2 — RLS as the only real security boundary.** Application code
  is allowed to have bugs; the database is not allowed to leak rows
  across users because of one. Every table ships with RLS from the
  migration that creates it — never added later "when we get to
  security."
- **TG-3 — One consistent architecture, phase over phase.** No phase
  introduces a new state library, a new styling approach, or a new data
  -access pattern without an explicit architecture addendum reviewed
  before code. This document set is the contract.
- **TG-4 — Score integrity.** Nothing that affects a student's stats,
  streak, or achievements is ever computed or asserted client-side.
  `record_answer` and its future siblings (achievement unlocks) are the
  single source of truth, enforced by Postgres, not by trusting the
  browser.
- **TG-5 — Horizontal scalability by default.** No server-side session
  state outside Supabase-managed auth cookies; the Next.js app can run
  as N stateless instances behind Vercel with no sticky-session
  requirement.
- **TG-6 — Maintainability over cleverness.** A new engineer should be
  able to read `docs/02-FOLDER-STRUCTURE.md`, find the right folder for
  a feature, and predict where its data-fetching hook and RLS policy
  live, without reading the whole codebase first.

## 4. Success Metrics (how BG/TG are measured post-launch)

| Metric | Target |
|---|---|
| D7 retention (registered users returning within 7 days) | ≥ 35% |
| Median daily-goal completion rate among active users | ≥ 50% |
| Mistake-file → mastered conversion rate | tracked, no hard target at launch |
| Lighthouse (Performance / SEO / A11y) | ≥ 95 each |
| p95 page load (dashboard, question page) | < 2.5s on 4G |
| Admin time to publish 100 imported questions | < 5 minutes |
