# API, Component & State Management Architecture

## 1. API Architecture

There is no separate REST/GraphQL layer. The API surface **is**
Supabase, accessed two ways, chosen deliberately per case:

| Access pattern | When used | Where |
|---|---|---|
| Direct table query via Supabase client (RLS-enforced) | Simple reads/writes scoped to `auth.uid()` (favorites, profile edits, reading published questions) | `lib/supabase/client.ts` (Client Components) or `server.ts` (Server Components) |
| Postgres RPC (`supabase.rpc(...)`) | Any write that must be atomic or touches more than one table (answer submission, achievement unlocks, admin bulk import) | Defined in `supabase/schema.sql` / `supabase/migrations/*` |
| Next.js Route Handler (`app/**/route.ts`) | Only when we need server-only secrets (service role key) or third-party calls (OAuth callback, CSV/Excel parsing before insert) | `app/auth/callback/route.ts`, `app/api/admin/import/route.ts` (Phase: Bulk Import) |

Rules:
- Client code never uses the service role key. Only Route Handlers may.
- Every RPC is `security definer` but re-validates `auth.uid()` inside
  the function body — it does not trust a `user_id` parameter for
  identity, only for filtering (see `record_answer` in schema.sql).
- No bespoke REST wrapper is added "for consistency" — Supabase's
  auto-generated PostgREST layer plus RPCs is the whole API. This is a
  constraint from §7 of the SRS.

## 2. Component Architecture

Four layers, strictly one-directional (a layer only imports from the
layer below it):

```
app/**/page.tsx        → composes hooks + components, no business logic
components/**           → presentational + local UI state only
hooks/**                → all data fetching, mutation, derived state
lib/**, types/**        → pure functions, Supabase clients, shared types
```

Component categories (see folder structure doc):
- **`ui/`** — zero business awareness. A `Button` doesn't know what
  Alpha.Qudrat is. Reused everywhere, styled via the design tokens in
  `tailwind.config.ts`.
- **`layout/`** — app chrome (Navbar, admin sidebar). Reads auth state
  via `useAuth` but does not fetch domain data.
- **Feature folders** (`question/`, `stats/`, `admin/`) — composite
  components that accept domain data as props from a hook; they do not
  call Supabase themselves. E.g. `QuestionCard` receives `question`,
  `onSelect`, etc. — it has never seen a Supabase client.

This split is why `useQuestionEngine` exists instead of fetching inside
`QuestionCard`: the component stays testable and reusable (e.g. later
reused identically for Smart Review, which it already is).

## 3. State Management Architecture

No global state library (Redux/Zustand) in v1 — deliberate, per SRS
constraints, given the app is mostly server-owned data with narrow
client interactivity. State lives in three tiers:

| Tier | Mechanism | Example |
|---|---|---|
| Server state | Supabase, fetched in Server Components where possible, else in hooks with local `useState` + `useEffect` | dashboard stats, admin overview counts |
| Session/auth state | `useAuth` hook, backed by `supabase.auth.onAuthStateChange` subscription | current user, profile, role |
| Ephemeral UI state | `useState` local to the component/hook that owns the interaction | selected choice, revealed/unrevealed, modal open |

If a future phase needs state shared across more than two unrelated
component subtrees (e.g. a global toast queue), that is the trigger to
introduce a single React Context — not a full state library — and it
must be documented as an addendum here before being added.

Data mutation pattern: every mutation hook (`useQuestionEngine.selectChoice`,
future `useSections.createSection`, etc.) follows the same shape —
optimistic-safe, calls Supabase, updates local state from the response,
never trusts a client-guessed result for anything security- or
score-relevant (that's what the RPCs are for).
