-- ============================================================
-- Alpha.Qudrat — Migration 0008 (Phase 7: Performance indexes)
-- Additive only, indexes only — no columns, tables, or data touched.
-- Run after 0007_pre_phase7_admin_platform.sql.
-- ============================================================

-- Admin user-list filtering (ban status, search) — frequent full-table
-- scans on profiles today without this.
create index if not exists idx_profiles_status on public.profiles (status);
create index if not exists idx_profiles_role on public.profiles (role);

-- Shop browsing filters by type + active state together constantly
-- (useShop, ShopManager) — the existing single-column indexes from
-- earlier phases don't cover this combined access pattern.
create index if not exists idx_cosmetic_items_type_active on public.cosmetic_items (type, is_active);
create index if not exists idx_cosmetic_items_archived on public.cosmetic_items (archived_at) where archived_at is not null;

-- Sections/questions published-state filtering (public browsing +
-- admin archived view) beyond the existing section_id index.
create index if not exists idx_sections_published on public.sections (is_published);
create index if not exists idx_questions_published on public.questions (is_published);

-- Leaderboard/statistics aggregate over answers by date range — the
-- existing idx_answers_user index doesn't help period-filtered scans
-- across all users (get_leaderboard's weekly/monthly branches).
create index if not exists idx_answers_answered_at on public.answers (answered_at);

-- Achievement category filtering (achievements page, admin manager).
create index if not exists idx_achievements_category on public.achievements (category);
