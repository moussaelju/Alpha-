# Software Requirements Specification — Alpha.Qudrat

Status: **APPROVED BASELINE v1.0**
Owner: Lead Software Architect
This document is the source of truth. Any future change to scope must be
appended as a dated addendum at the bottom — never silently edited.

## 1. Purpose

Alpha.Qudrat is an independent, community-run educational platform (Alpha
Telegram community) that lets students practice Quantitative Aptitude
(القدرة الكمية) questions collected by the community. Educational use
only. Not affiliated with, endorsed by, or representing Qiyas.

## 2. Scope

In scope: student-facing practice platform (questions, mistake file,
smart review, stats, achievements, favorites, search), single-super-admin
content/user management, auth, SEO, PWA.

Out of scope (v1): payments, multi-admin roles, mobile native apps,
real-time multiplayer/competitions, official Qiyas data integration.

## 3. Stakeholders

- **Students** — primary users, practice and track progress.
- **Super Admin** — exactly one account, manages content and users.
- **Alpha community** — content source (questions ingested via admin
  bulk import).

## 4. Definitions

- **Section**: a topic grouping of questions (e.g. "النسب والتناسب").
- **Mistake file**: per-user, per-question record of wrong answers.
- **Smart Review**: a practice session sourced only from a user's
  un-mastered mistakes.
- **Mastered**: a mistake the user has explicitly marked as resolved.

## 5. Functional Requirements

### 5.1 Authentication (FR-AUTH)
- FR-AUTH-1: Users register with email/password or Google OAuth.
- FR-AUTH-2: Email verification required before first login (Supabase
  default flow).
- FR-AUTH-3: Password reset via emailed link.
- FR-AUTH-4: A `profiles` row is auto-created on signup (DB trigger).
- FR-AUTH-5: Exactly one account may ever hold `role = super_admin`,
  enforced at the database level, not just in application code.

### 5.2 Question Practice (FR-QUIZ)
- FR-QUIZ-1: Questions are presented one at a time within a section.
- FR-QUIZ-2: Each question has exactly 4 choices, exactly 1 correct.
- FR-QUIZ-3: Questions may optionally include an image.
- FR-QUIZ-4: On answer, the correct choice and explanation are revealed;
  the choice is locked after first selection.
- FR-QUIZ-5: A per-question timer and section progress bar are shown.
- FR-QUIZ-6: Users can navigate forward/back within an in-progress
  session; backward navigation does not erase recorded answers.

### 5.3 Mistake File (FR-MIS)
- FR-MIS-1: Every wrong answer upserts a row in `mistakes`, keyed by
  `(user_id, question_id)` — never duplicated.
- FR-MIS-2: `wrong_count` increments on repeat mistakes;
  `last_wrong_at` updates.
- FR-MIS-3: Users can mark a mistake "mastered," removing it from
  active review without deleting history.
- FR-MIS-4: Users can retry a mistake directly from the mistake file.

### 5.4 Smart Review (FR-REV)
- FR-REV-1: Generates a practice session sourced exclusively from
  un-mastered `mistakes` rows for the current user.
- FR-REV-2: Ordered by most recently wrong first (configurable later).

### 5.5 Statistics (FR-STAT)
- FR-STAT-1: Total questions solved, correct %, wrong %, average time.
- FR-STAT-2: Weakest/strongest topics by tag/section accuracy.
- FR-STAT-3: Weekly and monthly progress charts.

### 5.6 Achievements (FR-ACH)
- FR-ACH-1: Threshold-based badges (100/500/1000 questions, perfect
  section, 7/30-day streak).
- FR-ACH-2: Awarded automatically server-side; never client-asserted.

### 5.7 Favorites & Search (FR-FAV / FR-SRCH)
- FR-FAV-1: Users can bookmark any question.
- FR-SRCH-1: Search by question text, tag, difficulty, section.

### 5.8 Admin (FR-ADM)
- FR-ADM-1: CRUD for sections (create/edit/delete/reorder).
- FR-ADM-2: CRUD for questions incl. image upload, tags, difficulty.
- FR-ADM-3: Bulk import via CSV, Excel, JSON; export backup.
- FR-ADM-4: User management — ban/unban/delete.
- FR-ADM-5: Announcements CRUD.
- FR-ADM-6: Site settings incl. maintenance mode.
- FR-ADM-7: `/admin/**` is unreachable and unlisted (404) for anyone
  who is not the super admin, including a logged-in student typing the
  URL directly.

## 6. Non-Functional Requirements

- NFR-1 (Performance): Lighthouse score ≥ 95 on landing and dashboard.
- NFR-2 (Security): All data access mediated by Supabase RLS; no table
  is ever queried with RLS disabled from client code.
- NFR-3 (Availability): Stateless Next.js app, horizontally scalable;
  no in-memory session state.
- NFR-4 (i18n): Arabic RTL only for v1; copy lives in component text
  now, extracted to a dictionary in a later phase if English is added.
- NFR-5 (Accessibility): Keyboard-navigable question flow; visible
  focus states; color contrast meets WCAG AA against the black/gold
  theme.
- NFR-6 (Maintainability): No file may implement more than one
  architectural concern (see Component Architecture); every DB write
  path for score-affecting actions goes through a Postgres RPC, never
  ad-hoc client-side multi-table writes.
- NFR-7 (Compatibility): New phases must not rename existing DB
  columns/tables or change existing RPC signatures without a migration
  file and a version note in `docs/08-CHANGELOG.md`.

## 7. Constraints

- Stack is fixed: Next.js 14 (App Router) + TypeScript + Tailwind +
  Framer Motion + Supabase. Changing this requires an explicit
  architecture addendum, not an implicit swap mid-project.
- Dark mode + black/gold theme only, Arabic RTL only, for v1.

## 8. Assumptions

- Content (questions) is sourced/vetted by the Alpha community and
  entered by the super admin, primarily via bulk import.
- Traffic target ~100k registered students; read-heavy workload
  (practice) vastly outweighs write workload (admin content edits).

## Addenda
_(none yet — future scope changes appended here with date)_
