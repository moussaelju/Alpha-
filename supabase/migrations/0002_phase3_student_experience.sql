-- ============================================================
-- Alpha.Qudrat — Migration 0002 (Phase 3: Student Experience)
-- Additive only. Run after 0001_phase2_admin_cms.sql.
-- ============================================================

-- ------------------------------------------------------------
-- FLAGGED QUESTIONS (student-reported problem questions —
-- distinct from `favorites`, which is a bookmark, not a report)
-- ------------------------------------------------------------
create table public.flagged_questions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create index idx_flagged_questions_question on public.flagged_questions(question_id);

alter table public.flagged_questions enable row level security;

create policy "flagged_questions_own_insert" on public.flagged_questions
  for insert with check (auth.uid() = user_id);

create policy "flagged_questions_own_select" on public.flagged_questions
  for select using (auth.uid() = user_id or public.is_admin());

create policy "flagged_questions_admin_delete" on public.flagged_questions
  for delete using (public.is_admin());

-- ------------------------------------------------------------
-- RPC: get_section_progress
-- One round trip for the Sections page: per-section total published
-- question count + how many of them the current user has answered
-- at least once. security definer + stable so it can read `questions`
-- broadly (already public-readable) while scoping the "solved" count
-- to auth.uid() without a client-supplied user id.
-- ------------------------------------------------------------
create or replace function public.get_section_progress()
returns table(section_id uuid, total_questions bigint, solved_questions bigint)
language sql
security definer
stable
as $$
  select
    q.section_id,
    count(distinct q.id) as total_questions,
    count(distinct a.question_id) as solved_questions
  from public.questions q
  left join public.answers a
    on a.question_id = q.id and a.user_id = auth.uid()
  where q.is_published = true
  group by q.section_id;
$$;
