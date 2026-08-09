-- ============================================================
-- Alpha.Qudrat — Production Database Schema (Supabase / Postgres)
-- ============================================================
-- Run in Supabase SQL editor, top to bottom, on a fresh project.

create extension if not exists "uuid-ossp";

-- ------------------------------------------------------------
-- ENUMS
-- ------------------------------------------------------------
create type user_role as enum ('student', 'super_admin');
create type difficulty as enum ('easy', 'medium', 'hard');
create type user_status as enum ('active', 'banned');

-- ------------------------------------------------------------
-- PROFILES (extends auth.users — never store role in auth.users metadata,
-- always resolve role server-side from this table)
-- ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  avatar_url text,
  role user_role not null default 'student',
  status user_status not null default 'active',
  daily_goal integer not null default 20,
  study_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Hard guarantee: only one super_admin row can ever exist.
create unique index one_super_admin_only
  on public.profiles ((role = 'super_admin'))
  where role = 'super_admin';

-- Only the account matching SUPER_ADMIN_EMAIL (set as a DB setting or
-- checked in the trigger below) may ever be promoted. Adjust the email
-- inline here to match your .env SUPER_ADMIN_EMAIL.
create or replace function public.enforce_single_admin()
returns trigger as $$
begin
  if new.role = 'super_admin' then
    if (select email from auth.users where id = new.id) is distinct from
       current_setting('app.super_admin_email', true) then
      raise exception 'Only the designated super admin account may hold this role';
    end if;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_enforce_single_admin
  before insert or update of role on public.profiles
  for each row execute function public.enforce_single_admin();

-- Auto-create profile row when a user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)) || '_' || substr(new.id::text, 1, 4),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_handle_new_user
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- SECTIONS
-- ------------------------------------------------------------
create table public.sections (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title text not null,
  description text,
  icon text,
  order_index integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- QUESTIONS
-- ------------------------------------------------------------
create table public.questions (
  id uuid primary key default uuid_generate_v4(),
  section_id uuid not null references public.sections(id) on delete cascade,
  body text not null,
  image_url text,
  explanation text not null,
  difficulty difficulty not null default 'medium',
  tags text[] not null default '{}',
  order_index integer not null default 0,
  is_published boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_questions_section on public.questions(section_id);
create index idx_questions_tags on public.questions using gin(tags);
create index idx_questions_search on public.questions using gin(to_tsvector('arabic', body));

-- ------------------------------------------------------------
-- CHOICES (4 per question, exactly one correct — enforced in app layer
-- + a partial unique index to prevent >1 correct choice per question)
-- ------------------------------------------------------------
create table public.choices (
  id uuid primary key default uuid_generate_v4(),
  question_id uuid not null references public.questions(id) on delete cascade,
  body text not null,
  is_correct boolean not null default false,
  order_index integer not null default 0
);

create unique index one_correct_choice_per_question
  on public.choices (question_id)
  where is_correct = true;

create index idx_choices_question on public.choices(question_id);

-- ------------------------------------------------------------
-- USER ANSWERS (append-only log — powers statistics)
-- ------------------------------------------------------------
create table public.answers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  choice_id uuid not null references public.choices(id),
  is_correct boolean not null,
  time_taken_seconds integer,
  answered_at timestamptz not null default now()
);

create index idx_answers_user on public.answers(user_id, answered_at desc);
create index idx_answers_question on public.answers(question_id);

-- ------------------------------------------------------------
-- MISTAKES (one row per user+question, never duplicated)
-- ------------------------------------------------------------
create table public.mistakes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  wrong_count integer not null default 1,
  last_wrong_at timestamptz not null default now(),
  is_mastered boolean not null default false,
  mastered_at timestamptz,
  unique (user_id, question_id)
);

create index idx_mistakes_user on public.mistakes(user_id, is_mastered);

-- ------------------------------------------------------------
-- FAVORITES
-- ------------------------------------------------------------
create table public.favorites (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, question_id)
);

-- ------------------------------------------------------------
-- DAILY GOALS PROGRESS (one row per user per day)
-- ------------------------------------------------------------
create table public.daily_progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  progress_date date not null default current_date,
  questions_answered integer not null default 0,
  goal_snapshot integer not null default 20,
  unique (user_id, progress_date)
);

-- ------------------------------------------------------------
-- ACHIEVEMENTS
-- ------------------------------------------------------------
create table public.achievements (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,          -- e.g. 'q_100', 'streak_7'
  title text not null,
  description text,
  icon text,
  threshold integer                    -- e.g. 100 questions, 7 day streak
);

create table public.user_achievements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

-- ------------------------------------------------------------
-- ANNOUNCEMENTS
-- ------------------------------------------------------------
create table public.announcements (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  body text not null,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- SITE SETTINGS (single row, admin-editable: maintenance mode etc.)
-- ------------------------------------------------------------
create table public.site_settings (
  id boolean primary key default true check (id),
  maintenance_mode boolean not null default false,
  maintenance_message text,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.sections enable row level security;
alter table public.questions enable row level security;
alter table public.choices enable row level security;
alter table public.answers enable row level security;
alter table public.mistakes enable row level security;
alter table public.favorites enable row level security;
alter table public.daily_progress enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.announcements enable row level security;
alter table public.site_settings enable row level security;

-- Helper: is the current user the super admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin'
  );
$$ language sql security definer stable;

-- PROFILES: users read/update their own row; admin reads/updates all
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id and role = 'student');
create policy "profiles_admin_update_any" on public.profiles
  for update using (public.is_admin());

-- SECTIONS: everyone can read published sections; only admin writes
create policy "sections_select_published" on public.sections
  for select using (is_published = true or public.is_admin());
create policy "sections_admin_write" on public.sections
  for insert with check (public.is_admin());
create policy "sections_admin_update" on public.sections
  for update using (public.is_admin());
create policy "sections_admin_delete" on public.sections
  for delete using (public.is_admin());

-- QUESTIONS: everyone can read published; only admin writes
create policy "questions_select_published" on public.questions
  for select using (is_published = true or public.is_admin());
create policy "questions_admin_write" on public.questions
  for insert with check (public.is_admin());
create policy "questions_admin_update" on public.questions
  for update using (public.is_admin());
create policy "questions_admin_delete" on public.questions
  for delete using (public.is_admin());

-- CHOICES: readable alongside their question; only admin writes
create policy "choices_select_all" on public.choices
  for select using (true);
create policy "choices_admin_write" on public.choices
  for insert with check (public.is_admin());
create policy "choices_admin_update" on public.choices
  for update using (public.is_admin());
create policy "choices_admin_delete" on public.choices
  for delete using (public.is_admin());

-- ANSWERS: users insert/read only their own
create policy "answers_own_select" on public.answers
  for select using (auth.uid() = user_id or public.is_admin());
create policy "answers_own_insert" on public.answers
  for insert with check (auth.uid() = user_id);

-- MISTAKES: users manage only their own
create policy "mistakes_own_all" on public.mistakes
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- FAVORITES: users manage only their own
create policy "favorites_own_all" on public.favorites
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- DAILY PROGRESS: users manage only their own
create policy "daily_progress_own_all" on public.daily_progress
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ACHIEVEMENTS: readable by all, writable by admin only
create policy "achievements_select_all" on public.achievements
  for select using (true);
create policy "achievements_admin_write" on public.achievements
  for insert with check (public.is_admin());

-- USER ACHIEVEMENTS: users read their own; system inserts via RPC (security definer)
create policy "user_achievements_own_select" on public.user_achievements
  for select using (auth.uid() = user_id);

-- ANNOUNCEMENTS: active ones readable by all; admin writes
create policy "announcements_select_active" on public.announcements
  for select using (is_active = true or public.is_admin());
create policy "announcements_admin_write" on public.announcements
  for insert with check (public.is_admin());
create policy "announcements_admin_update" on public.announcements
  for update using (public.is_admin());

-- SITE SETTINGS: readable by all, writable by admin only
create policy "site_settings_select_all" on public.site_settings
  for select using (true);
create policy "site_settings_admin_update" on public.site_settings
  for update using (public.is_admin());

-- ============================================================
-- RPC: record_answer — atomically logs an answer, updates mistakes,
-- updates daily progress and streak. Called from the client via
-- supabase.rpc('record_answer', {...}).
-- ============================================================
create or replace function public.record_answer(
  p_question_id uuid,
  p_choice_id uuid,
  p_time_taken integer default null
)
returns jsonb as $$
declare
  v_is_correct boolean;
  v_today date := current_date;
  v_goal integer;
begin
  select is_correct into v_is_correct from public.choices where id = p_choice_id and question_id = p_question_id;
  if v_is_correct is null then
    raise exception 'Invalid choice for this question';
  end if;

  insert into public.answers (user_id, question_id, choice_id, is_correct, time_taken_seconds)
  values (auth.uid(), p_question_id, p_choice_id, v_is_correct, p_time_taken);

  if not v_is_correct then
    insert into public.mistakes (user_id, question_id, wrong_count, last_wrong_at, is_mastered)
    values (auth.uid(), p_question_id, 1, now(), false)
    on conflict (user_id, question_id)
    do update set wrong_count = public.mistakes.wrong_count + 1,
                  last_wrong_at = now(),
                  is_mastered = false;
  end if;

  select daily_goal into v_goal from public.profiles where id = auth.uid();

  insert into public.daily_progress (user_id, progress_date, questions_answered, goal_snapshot)
  values (auth.uid(), v_today, 1, coalesce(v_goal, 20))
  on conflict (user_id, progress_date)
  do update set questions_answered = public.daily_progress.questions_answered + 1;

  -- streak bookkeeping
  update public.profiles
  set study_streak = case
        when last_active_date = v_today then study_streak
        when last_active_date = v_today - interval '1 day' then study_streak + 1
        else 1
      end,
      longest_streak = greatest(longest_streak,
        case
          when last_active_date = v_today then study_streak
          when last_active_date = v_today - interval '1 day' then study_streak + 1
          else 1
        end),
      last_active_date = v_today,
      updated_at = now()
  where id = auth.uid();

  return jsonb_build_object('is_correct', v_is_correct);
end;
$$ language plpgsql security definer;
