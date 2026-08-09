# Flows — Authentication, User, Admin

## 1. Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client (useAuth)
    participant M as middleware.ts
    participant S as Supabase Auth
    participant DB as Postgres (profiles)

    U->>C: Submit register form
    C->>S: auth.signUp(email, password, {username})
    S->>DB: trigger handle_new_user() → insert profiles row
    S-->>U: Confirmation email
    U->>S: Click confirm link
    U->>C: Submit login form
    C->>S: auth.signInWithPassword()
    S-->>C: session (JWT in cookies via @supabase/ssr)
    U->>M: Request /dashboard
    M->>S: getUser() (refresh if needed)
    alt no session
        M-->>U: redirect /login?redirect=/dashboard
    else session valid
        M-->>U: allow, forward request
    end
```

Google OAuth follows the same shape via `signInWithOAuth` →
`/auth/callback` route handler → session cookie set → redirect to
`/dashboard`.

Password reset: `resetPasswordForEmail` → emailed link → `/reset-password`
page (Phase: Auth Hardening) → `updateUser({ password })`.

## 2. User Flow (student)

```mermaid
flowchart TD
    A[Landing] --> B[Register / Login]
    B --> C[Dashboard]
    C --> D[Sections list]
    D --> E[Question practice - one at a time]
    E -->|correct| F[Reveal explanation, Next]
    E -->|wrong| G[record_answer RPC upserts mistakes]
    G --> F
    F --> H{More questions?}
    H -->|yes| E
    H -->|no| C
    C --> I[Mistake File]
    I --> J[Smart Review session]
    I --> K[Mark mastered]
    C --> L[Statistics]
    C --> M[Favorites]
    C --> N[Profile / Settings]
```

Session continuity: the current section + question index is not
persisted server-side in v1 (NFR scope). "Continue where you stopped"
(Extra Feature in original brief) is implemented client-side via the
last `order_index` of the user's most recent `answers` row per section
— tracked in Phase: Continue Session, not Phase 0.

## 3. Admin Flow

```mermaid
flowchart TD
    A[Any request to /admin/**] --> B[middleware.ts: getUser()]
    B -->|no user| C[redirect /login]
    B -->|user exists| D[query profiles.role for user.id]
    D -->|role != super_admin or banned| E[rewrite → /404]
    D -->|role == super_admin and active| F[allow]
    F --> G[admin/layout.tsx re-checks role server-side]
    G --> H[Render admin shell + nested page]
    H --> I[Sections CRUD]
    H --> J[Questions CRUD + bulk import]
    H --> K[Users: ban / unban / delete]
    H --> L[Announcements CRUD]
    H --> M[Site settings]
```

Two independent checks (middleware + layout) are intentional
defense-in-depth: middleware blocks at the edge before any admin code
runs; the layout re-checks in case middleware is ever bypassed by a
future refactor (e.g. a route added outside the matcher).

Nobody except the single `super_admin` row can ever pass step D — this
is guaranteed by the database, not by this flow. See ER Diagram §Key
invariants.
