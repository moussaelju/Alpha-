# Security & Deployment Architecture

## 1. Security Architecture

### 1.1 Layered defense
1. **Database (RLS)** — the real boundary. Every table has RLS enabled;
   policies scope rows to `auth.uid()` or require `is_admin()`. Even if
   application code has a bug, Postgres refuses the row.
2. **Edge middleware** (`src/middleware.ts`) — blocks unauthenticated
   access to protected routes and unauthorized access to `/admin/**`
   before any React renders, and disguises the admin area as a 404
   rather than a 403 to avoid signaling its existence.
3. **Server Component re-check** (`admin/layout.tsx`) — redundant role
   check in case a future route is added outside the middleware
   matcher.
4. **Application-level validation** — Zod schemas (`lib/validation/`)
   validate all admin form input before it reaches Supabase.

### 1.2 Roles
Exactly two platform-wide roles: `student`, `super_admin` (on
`profiles.role`) — this remains true through Phase 5 and is
enforced by the DB-level single-super-admin guarantee from Phase 0.

**Addendum (Phase 5):** chat/community features needed a notion of
"moderator," which the brief called "Admins" (plural). Rather than add
a third value to `profiles.role` — which would have required
reworking every RLS policy keyed on `is_admin()` — moderation
authority for chat is modeled as a **channel-scoped role**
(`chat_channel_members.role`: owner/admin/member, see
`supabase/migrations/0004_phase5_chat_social.sql`). A channel admin can
moderate that channel only (mute, warn, pin, delete messages there);
they have zero access to `/admin/**`, platform bans, or any other
admin tool. This keeps the original invariant intact while satisfying
the feature need — exactly the kind of change this section says must
go through an addendum instead of being bolted on ad hoc.

### 1.3 Secrets
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — safe to
  expose, RLS is the actual boundary.
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, used exclusively inside
  Route Handlers that need to bypass RLS for a specific, audited reason
  (e.g. admin bulk import writing thousands of rows in one transaction).
  Never imported into any file under `components/` or `hooks/`.
- `SUPER_ADMIN_EMAIL` — set as a Postgres database setting
  (`app.super_admin_email`), consumed only by the `enforce_single_admin`
  trigger. Not read by application code.

### 1.4 Abuse / integrity
- `record_answer` RPC re-derives `is_correct` server-side from
  `choices.is_correct` — the client only ever sends a `choice_id`, so a
  tampered client cannot self-report a correct answer.
- Achievement unlocks (Phase: Achievements) will follow the same
  pattern: computed and inserted by a `security definer` function, never
  inserted directly by client code (`user_achievements` has no client
  INSERT policy — see schema).
- Rate limiting on auth endpoints is delegated to Supabase Auth
  defaults; revisit if abuse is observed post-launch.

### 1.5 Content safety
- Admin-authored content (questions, announcements) is trusted input
  (single admin). User-generated content is not part of v1 scope (no
  comments/forums), which removes a large class of moderation concerns
  by design.

### 1.6 Storage structure (Supabase Storage)

```
question-images/            (bucket, public-read)
  └── {section_id}/{question_id}.{ext}
avatars/                    (bucket, public-read)
  └── {user_id}.{ext}
backups/                    (bucket, private — service role only)
  └── {yyyy-mm-dd}-export.json
```

Policies:
- `question-images`, `avatars`: `select` open to all (public read is
  required for `<Image>` rendering); `insert`/`update`/`delete`
  restricted to `is_admin()` for `question-images`, and to
  `auth.uid() = owner folder` for `avatars` (a user may only write
  `{their own id}.{ext}`).
- `backups`: no public policy at all — only reachable via a Route
  Handler using the service role key (admin export feature, Phase 2).
- File size/type constraints (max 2MB, `image/*` only) enforced both
  client-side (immediate feedback) and via Storage bucket config
  (actual boundary).

### 1.7 XSS protection
- React escapes all interpolated text by default; the codebase does
  not use `dangerouslySetInnerHTML` anywhere. If a future phase needs
  rich text (e.g. formatted explanations), it goes through an
  allow-listed sanitizer (e.g. `dompurify` with a strict tag allow-list)
  before render — never raw HTML from the DB.
- Admin-authored content (question body, explanations, announcements)
  is stored and rendered as plain text/markdown-lite, not raw HTML,
  closing off the main stored-XSS vector even though the admin is a
  trusted single account (defense in depth, not just trust).

### 1.8 CSRF protection
- Supabase Auth uses bearer-token/cookie sessions via `@supabase/ssr`
  with `SameSite=Lax` cookies by default, which blocks cross-site
  cookie submission for state-changing requests.
- All state-changing operations go through Supabase's client SDK
  (carries the user's JWT, validated server-side by Postgres/RLS, not
  by a trusted cookie alone) or Route Handlers that re-verify the
  session — never a plain `<form action>` GET/POST to a same-origin
  endpoint relying on cookies alone.
- Route Handlers that use the service role key (Storage backups, bulk
  import) additionally re-check `auth.uid()`'s role server-side before
  doing anything, so a forged request without a valid session JWT is
  rejected regardless of cookie behavior.

### 1.9 SQL injection protection
- No raw SQL string concatenation anywhere in application code. All
  access is via the Supabase client (parameterized under the hood) or
  `supabase.rpc()` calls with typed parameters into `plpgsql` functions
  using bound parameters, never string-built SQL.
- Admin bulk import (CSV/Excel/JSON) is parsed into typed objects in
  the Route Handler and inserted via the Supabase client's
  parameterized `.insert()`/RPC — the parsed file content is never
  concatenated into a SQL string.

### 1.10 Input validation
- Every admin form (sections, questions, choices, announcements) is
  validated client-side with a Zod schema from `lib/validation/` before
  submission, and the same constraints are mirrored in DB `check`
  constraints/`not null` where feasible (e.g. `username` length is
  both a Zod rule and a DB check constraint) — validation is never
  client-only.
- Bulk import runs every row through the same Zod schema used by the
  single-question admin form, so imported and manually-entered data
  can never diverge in validity.

### 1.11 Admin analytics (data source, not a new subsystem)
Admin Analytics (Phase 6) reads existing tables only — no new tracking
pipeline, no third-party analytics script, no additional PII
collection. Signup trend from `profiles.created_at`, DAU from distinct
`user_id` in `answers`/`daily_progress`, completion trend from
`daily_progress`. Keeping analytics derived from operational tables
(rather than a separate event-tracking system) avoids introducing a
second source of truth and a second security surface.

## 2. Deployment Architecture

```mermaid
flowchart LR
    Dev[Local dev: npm run dev] --> GH[GitHub repo]
    GH -->|push to main| Vercel[Vercel — Next.js hosting]
    GH -->|SQL migrations reviewed manually| SupaCloud[Supabase Cloud project]
    Vercel <-->|HTTPS, anon key| SupaCloud
    Vercel -->|service role key, server-only| SupaCloud
    Users[Students / Admin] --> Vercel
```

- **Hosting**: Vercel (or any Next.js-compatible host) for the app —
  stateless, horizontally scalable, matches NFR-3.
- **Database**: Supabase Cloud (managed Postgres + Auth + Storage).
  Storage bucket `question-images` holds question images, public-read,
  admin-only write (policy mirrors `questions` admin-write policy).
- **Environments**: `local` (`.env.local`, dev Supabase project or
  local Supabase CLI), `production` (Vercel env vars, prod Supabase
  project). Never share one Supabase project across environments.
- **Migrations**: `supabase/schema.sql` applied once to bootstrap a
  project. Every subsequent phase ships a numbered file in
  `supabase/migrations/`, applied manually via the Supabase SQL editor
  or CLI, in order, and recorded in `docs/08-CHANGELOG.md`. No phase
  may edit a previously-shipped migration file.
- **CI (Phase: later)**: lint + typecheck on PR before merge to `main`;
  `main` auto-deploys via Vercel's GitHub integration.
- **Rollback**: Vercel instant rollback to prior deployment for app
  code. DB migrations are additive-only (new columns nullable-first,
  no destructive drops in the same phase they're introduced) so a code
  rollback never leaves the schema in an incompatible state.
