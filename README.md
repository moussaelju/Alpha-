# ألفا قدرات — Alpha.Qudrat

Independent educational platform (Alpha Telegram community) for practicing
Quantitative Aptitude (قدرات كمي) questions. Not affiliated with Qiyas.

## What's in this Phase 1 build

This is a **real, runnable Next.js 14 + TypeScript + Tailwind + Supabase
codebase** — every file here has working logic, not placeholders. It
covers the foundation and the two features you called out as most
important: the question engine and the mistake file.

- Full Supabase schema (`supabase/schema.sql`): all core tables, RLS on
  every table, and a DB-level guarantee that only one `super_admin` can
  ever exist (partial unique index + trigger checking against
  `SUPER_ADMIN_EMAIL`).
- Auth: email/password + Google OAuth, register, login, forgot password
  (`src/app/(auth)/**`, `src/hooks/useAuth.ts`).
- Route protection in `src/middleware.ts`: every `/dashboard`, `/admin`,
  etc. request is checked server-side before render. `/admin` is gated
  by role read from `profiles`, and unauthorized hits are rewritten to
  a plain 404 — no leaked "admin exists" signal.
- Question engine (`src/hooks/useQuestionEngine.ts` +
  `src/components/question/QuestionCard.tsx`): one-by-one questions,
  4 choices, image support, timer, progress bar, next/previous,
  explanation reveal, tags.
- Mistake file, wired for real: answering wrong calls the
  `record_answer` Postgres RPC, which atomically logs the answer,
  upserts into `mistakes` (increments `wrong_count`, never duplicates),
  and updates the daily streak. `/mistakes` lists them with retry and
  "mark as mastered." Smart Review pulls a question set filtered to
  `mistakes` only.
- Dashboard with live stats (streak, daily goal progress, accuracy,
  mistake count) pulled straight from Supabase.
- Landing page, premium black/gold theme, full RTL Arabic, SEO metadata
  (Open Graph, Twitter cards) in the root layout.
- Admin shell: layout with a real server-side role check + nav, and an
  overview page pulling live counts.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project keys
```

In the Supabase SQL editor, run `supabase/schema.sql`, then set the
admin email the trigger checks against:

```sql
alter database postgres set app.super_admin_email = 'your-admin-email@example.com';
```

Enable Google OAuth under Supabase Auth providers if you want Google
login. Then:

```bash
npm run dev
```

## Roadmap — Phase 2 and beyond

Built on the same architecture already in place, in priority order:

1. **Sections CRUD + browsing UI** (`/sections`, `/admin/sections`) —
   list/create/edit/reorder.
2. **Admin question editor** — form + image upload to Supabase Storage,
   difficulty/tags, plus bulk import (CSV/Excel/JSON) and backup export.
3. **Statistics page** — charts (recharts) for weekly/monthly progress,
   weakest/strongest topics, backed by the `answers` table.
4. **Achievements** — seed `achievements` table, a Postgres function
   triggered after `record_answer` to check thresholds and insert into
   `user_achievements`, plus a toast/notification on unlock.
5. **Favorites, Search, Announcements, Settings, Profile pages.**
6. **Admin users management** — ban/unban/delete, respecting RLS.
7. **PWA manifest + service worker, Lighthouse pass, image optimization
   audit.**

Tell me which of these to build out next and I'll continue in the same
architecture and style.
