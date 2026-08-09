# Backup & Restore Guide

Three independent backup exports exist, all reachable from
`/admin/backup` (Pre-Phase 7) and all client-side, RLS-governed —
no service-role key is used for any export.

## 1. Content backup
Sections, questions, choices, announcements, site settings.
`exportFullBackup()` (Phase 2) — one JSON file.

## 2. Chat backup
Channels, messages, memberships, warnings, moderation actions.
`exportChatBackup()` (Phase 5) — one JSON file.

## 3. Platform configuration backup
Shop items, game settings, chat admin settings, themes, ambient
effects, bot messages, achievements.
`exportPlatformConfig()` (Pre-Phase 7) — one JSON file.

## Restoring

**Content and chat backups are export-only in this version** — there
is no one-click "restore this JSON" flow for them. Restoring either
means manually re-inserting rows via the Supabase SQL editor or Table
Editor from the exported JSON. This is a deliberate choice: blind
bulk-upserting user-generated content (chat messages, existing
sections/questions with live student progress attached) risks
duplicate-key conflicts and orphaned references that need human
judgment, not an automated script.

**Platform configuration supports partial automated import**
(`importPlatformConfig()`, Pre-Phase 7, also on `/admin/backup`):
only `game_settings` and `chat_admin_settings` — both single-row,
purely numeric/boolean config tables — are restored automatically.
Shop items, themes, ambient effects, bot messages, and achievements
from the same export file are intentionally **not** auto-imported,
for the same duplicate-key/orphaned-reference reason. The import tool
reports which sections it applied vs. skipped.

## Version history (a different, finer-grained safety net)

Independent of the JSON export/import above, Pre-Phase 7 added
per-row version history (`content_versions`) on 9 major tables —
every edit snapshots the row's prior state, restorable individually
from each admin page's "History" action (see `/admin/shop` for the
reference implementation). This is usually the faster way to undo a
single bad edit; the JSON backups are for full-platform disaster
recovery or migrating to a new Supabase project.

## Recommended cadence

- **Before any migration is applied to production**: take a content +
  platform-config backup.
- **Before bulk admin operations** (bulk price changes, bulk archive):
  the affected rows are individually versioned automatically — no
  manual backup needed first, but one doesn't hurt.
- **Routine**: weekly content backup is reasonable given how
  infrequently the question bank changes structurally; there's no
  automated schedule built — this is a manual action from
  `/admin/backup` today.
