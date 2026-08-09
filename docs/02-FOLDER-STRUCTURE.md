# Folder Structure — Baseline

This is the permanent shape of the repo. New features add files inside
these buckets; they do not introduce new top-level buckets without an
architecture addendum.

```
alpha-qudrat/
├── docs/                          # This architecture set + phase changelog
├── supabase/
│   ├── schema.sql                 # Baseline schema (Phase 0)
│   └── migrations/                # One file per phase, additive only
│       └── 0001_phaseN_description.sql
├── public/
│   ├── manifest.json              # PWA (Phase: PWA)
│   └── icons/
├── src/
│   ├── middleware.ts              # Session refresh + route guards (edge)
│   ├── app/                       # Next.js App Router — pages only.
│   │   │                          #   No business logic lives here beyond
│   │   │                          #   composing hooks + components.
│   │   ├── layout.tsx             # Root layout, metadata, fonts
│   │   ├── globals.css
│   │   ├── page.tsx                # Landing
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── forgot-password/page.tsx
│   │   ├── auth/callback/route.ts  # OAuth + email-confirm callback
│   │   ├── dashboard/page.tsx
│   │   ├── sections/
│   │   │   └── page.tsx
│   │   ├── questions/[sectionId]/page.tsx
│   │   ├── mistakes/page.tsx
│   │   ├── favorites/page.tsx
│   │   ├── statistics/page.tsx
│   │   ├── profile/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── announcements/page.tsx
│   │   └── admin/
│   │       ├── layout.tsx          # Server-side role re-check
│   │       ├── page.tsx            # Overview
│   │       ├── sections/page.tsx
│   │       ├── questions/page.tsx
│   │       ├── questions/import/page.tsx
│   │       ├── users/page.tsx
│   │       ├── announcements/page.tsx
│   │       └── settings/page.tsx
│   ├── components/
│   │   ├── ui/                    # Pure, stateless design-system atoms
│   │   │   (Button, Card, Input, Modal, Badge, Skeleton, Toast...)
│   │   ├── layout/                 # Navbar, Sidebar, Footer, AdminSidebar
│   │   ├── question/               # QuestionCard, ChoiceButton, Timer
│   │   ├── stats/                  # Chart wrappers (Phase: Statistics)
│   │   ├── admin/                  # SectionForm, QuestionForm, ImportWizard
│   │   └── shared/                 # Cross-cutting composites (SearchBar...)
│   ├── hooks/                      # All client-side data + behavior logic
│   │   (useAuth, useQuestionEngine, useMistakes, useStatistics, ...)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts           # Browser client
│   │   │   ├── server.ts           # Server Component / Route Handler client
│   │   │   └── middleware.ts       # Edge client for middleware.ts
│   │   ├── validation/             # Zod schemas, one file per entity
│   │   ├── utils.ts
│   │   └── constants.ts            # Enums, thresholds, route lists
│   └── types/
│       └── database.ts             # Hand-maintained types mirroring schema
├── .env.example
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

## Rules

1. **`app/` is composition-only.** A page file wires a hook to
   components. If a page file needs a `useEffect` doing more than
   calling a hook, that logic belongs in a hook.
2. **One hook per concern.** `useQuestionEngine` will never grow to
   also handle statistics; `useStatistics` is a separate hook even
   though both read `answers`.
3. **All Supabase table access goes through `lib/supabase/{client,server}.ts`.**
   No component imports `@supabase/supabase-js` directly.
4. **Score-affecting writes are RPCs**, defined in
   `supabase/schema.sql` (Phase 0) or `supabase/migrations/*` (later
   phases), never multi-step client-side `.insert()` chains.
5. **Migrations are additive.** `supabase/schema.sql` is the Phase 0
   baseline and is never edited again after Phase 0 ships. Every
   later phase adds a new file under `supabase/migrations/`.
