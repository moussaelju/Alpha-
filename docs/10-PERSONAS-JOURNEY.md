# User Personas & User Journey

This is distinct from `04-FLOWS.md`: that document maps *screen-to-screen
navigation logic*; this one maps *why a real person moves through the
product over time*. Both stay in sync — a phase that changes navigation
must be checked against the journey below.

## 1. Personas

### Persona A — "Sara," the exam-anxious senior
- 17–18 years old, final year, sitting Qudrat within months.
- Motivation: reduce anxiety by drilling weak areas repeatedly.
- Behavior: short, frequent sessions (10–15 min), heavy Mistake File
  user, checks streak daily.
- Needs from the product: fast question loading, a mistake file that
  never loses a wrong answer, a visible sense of progress (streak,
  daily goal) to counter anxiety with momentum.

### Persona B — "Omar," the community-driven grinder
- 18–20, retaking Qudrat to improve his score, active in the Alpha
  Telegram group.
- Motivation: competitive improvement, trusts Alpha community content
  over generic prep books.
- Behavior: long sessions, works section-by-section methodically,
  cares about statistics (weakest topics) more than streaks.
- Needs: accurate difficulty tagging, deep statistics, search by tag.

### Persona C — "The Super Admin" (Alpha community content lead)
- Manages the question bank sourced from the community.
- Motivation: publish high volumes of vetted questions with minimal
  friction; keep the platform healthy (no spam accounts, no outages).
- Behavior: infrequent but high-intensity sessions (bulk import),
  occasional user-management and announcement tasks.
- Needs: bulk import that doesn't silently fail, clear validation
  errors, a dashboard that surfaces problems (reported issues, growth)
  without digging.

## 2. User Journey (Sara, end-to-end narrative)

1. **Discovery** — sees the platform shared in the Alpha Telegram group,
   opens the landing page on mobile.
2. **First impression (0–10s)** — premium dark/gold design signals
   quality; the "not affiliated with Qiyas" disclosure builds trust
   through honesty rather than eroding it.
3. **Registration** — signs up with Google in two taps (friction here
   directly costs BG-1 conversion).
4. **First session** — lands on dashboard, sees an empty state nudging
   her to a recommended section; completes ~10 questions.
5. **First mistake** — gets a question wrong; sees the explanation
   immediately, and later discovers it saved to her Mistake File
   without her doing anything — this is the moment that builds the
   "this app has my back" trust that drives BG-2 retention.
6. **Habit formation (days 2–14)** — daily goal + streak counter pull
   her back; Mistake File grows, then starts shrinking as she masters
   items — visible progress.
7. **Pre-exam intensification (final weeks)** — shifts to Smart Review
   almost exclusively, checks Statistics for weakest topics, uses
   Search to drill specific tags.
8. **Post-exam** — either churns (goal achieved) or stays to help
   juniors — a future community feature, out of scope for v1 but a
   reason `announcements` and community trust matter now.

## 3. User Journey (Super Admin, recurring cycle)

1. Community surfaces new vetted questions (outside the platform, e.g.
   Telegram/Sheets).
2. Admin logs in via the same login page — no separate portal — and is
   routed to `/admin` because, and only because, their `profiles.role`
   is `super_admin`.
3. Bulk-imports a batch via CSV/Excel/JSON, reviews validation errors,
   fixes source data, re-imports.
4. Spot-checks a few questions in the public UI (dogfooding the exact
   student experience).
5. Publishes an announcement if relevant (new section added, etc.).
6. Periodically checks Admin Analytics (Phase 6) for growth/engagement
   and Users for any bans needed.

These two journeys are the acceptance-test narrative for every phase:
a phase isn't "done" until it measurably shortens or smooths a step
above.
