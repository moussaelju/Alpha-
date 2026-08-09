# Site Map, Information Architecture & Page Specifications

## 1. Site Map

```
/
├── /login
├── /register
├── /forgot-password
├── /auth/callback                (route handler, not a visible page)
├── /dashboard                    [auth required]
├── /sections                     [auth required]
├── /questions/[sectionId]        [auth required]
├── /mistakes                     [auth required]
├── /favorites                    [auth required]
├── /statistics                   [auth required]
├── /announcements                [auth required]
├── /profile                      [auth required]
├── /settings                     [auth required]
├── /admin                        [super_admin only — else 404]
│   ├── /admin/sections
│   ├── /admin/questions
│   ├── /admin/questions/import
│   ├── /admin/users
│   ├── /admin/announcements
│   ├── /admin/analytics
│   └── /admin/settings
└── /404                          (also served for unauthorized /admin/**)
```

This matches `docs/02-FOLDER-STRUCTURE.md` `app/` tree exactly — the
site map is not aspirational, it's the folder structure read as a user
would experience it.

## 2. Information Architecture

Primary nav (student, `Navbar.tsx`): Dashboard, Sections, Mistake File,
Statistics, Favorites — five items max, matching the five-item mobile
nav constraint (no horizontal scrolling on a bottom nav bar).
Secondary/overflow: Announcements, Profile, Settings — reachable via
avatar menu, not primary nav, since they're infrequent destinations
(Persona A/B both check them rarely per the journey doc).

Content hierarchy for the question domain, top to bottom:
`Section → Question → Choice`, mirrored exactly by the DB
(`sections → questions → choices`) and by the URL
(`/questions/[sectionId]`) — no divergence between IA, DB, and routing
is allowed, since that divergence is what usually rots over phases.

Admin IA mirrors the student IA's domain objects (Sections, Questions)
plus operational concerns (Users, Announcements, Analytics, Settings)
kept in a separate sidebar namespace (`/admin/*`) so student and admin
information spaces never visually or navigationally blend — reinforces
the security posture in `06-SECURITY-DEPLOYMENT.md` (the admin area
should never feel like "one click away" from the student app).

## 3. Page Specifications

For each page: purpose, primary components, key states. Components
referenced already exist or are named per `02-FOLDER-STRUCTURE.md`
conventions for later phases.

| Page | Purpose | Key components | States to design for |
|---|---|---|---|
| Landing (`/`) | Convert visitors → registrations | Hero, feature Cards, stats strip, CTA | logged-out only (redirect to `/dashboard` if session exists — Phase 1 hardening) |
| Login / Register / Forgot Password | Auth entry | `Input`, `Button`, OAuth button | loading, error, (register) email-sent success |
| Dashboard | Daily home base, re-engagement | stat `Card`s, streak, goal progress bar, shortcuts | empty state (new user, 0 answers), loaded state |
| Sections | Browse practice topics | Section `Card` grid, per-section progress | loading skeleton, empty (no published sections) |
| Question (`/questions/[sectionId]`) | Core practice loop | `QuestionCard`, progress bar, timer | loading, empty section, mid-session, session-complete |
| Mistake File | Review + master weak points | Mistake list `Card`s, retry/master actions | empty ("no mistakes — great job") |
| Statistics | Motivate + inform via data | Chart wrappers (recharts), weak/strong topic list | loading, empty (new user has no answers yet) |
| Favorites | Bookmarked questions | reuse Mistake-file-style list, minus wrong-count | empty state |
| Announcements | Platform news | Announcement list/cards | empty |
| Profile | Identity + achievements | avatar, username, achievement badges | — |
| Settings | Preferences | daily goal input, account actions | saved-confirmation |
| Admin Overview | Operational at-a-glance | stat `Card`s (counts) | — |
| Admin Sections/Questions | Content management | tables/forms, `ImportWizard` | validation-error, bulk-import-progress |
| Admin Users | Moderation | user table, ban/unban/delete actions | confirm-destructive-action |
| Admin Analytics | Growth/engagement visibility | charts (signups, DAU, completion) | — |
| 404 | Graceful dead-end, also the admin disguise target | simple message + link home | — |

Design tokens (color, radius, shadow, motion) for all of the above are
already fixed in `tailwind.config.ts` (Phase 0) — page specs style
themselves from those tokens, they don't invent new ones per page.
