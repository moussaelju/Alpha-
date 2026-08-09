-- ============================================================
-- Alpha.Qudrat — Migration 0003 (Phase 4: Accounts, Profile,
-- Statistics, Achievements, Leaderboards)
-- Additive only. Run after 0002_phase3_student_experience.sql.
--
-- This migration is large; it is split into clearly labeled sections
-- so future phases can find and extend each piece independently.
-- ============================================================

-- ------------------------------------------------------------
-- SECTION 1: profiles extensions (accounts + gamification)
-- ------------------------------------------------------------
create type gender_type as enum ('male', 'female');

alter table public.profiles
  add column gender gender_type,
  add column phone text,
  add column phone_verified boolean not null default false,
  add column full_name text,
  add column bio text check (char_length(bio) <= 300),
  add column avatar_character text not null default 'default',
  add column level integer not null default 1,
  add column prestige integer not null default 0,
  add column xp integer not null default 0,
  add column alpha_coins integer not null default 0,
  add column alpha_score numeric(5,2) not null default 0 check (alpha_score >= 0 and alpha_score <= 100),
  add column total_correct integer not null default 0,
  add column total_wrong integer not null default 0,
  add column current_frame text not null default 'default',
  add column current_background text not null default 'default',
  add column current_title text,
  add column name_color text not null default '#D4AF37',
  add column profile_effect text not null default 'none',
  add column last_login timestamptz;

-- Uniqueness: multiple NULLs are allowed by Postgres unique indexes,
-- which is what we want pre-verification (phone starts null).
create unique index profiles_phone_unique on public.profiles (phone) where phone is not null;

-- ------------------------------------------------------------
-- SECTION 2: Phone OTP verification (custom, provider-agnostic)
--
-- No client-facing RLS policy is defined on purpose — this table is
-- only ever touched by Route Handlers using the service-role client
-- (src/lib/supabase/admin.ts), never directly from the browser. See
-- docs/08-CHANGELOG.md Phase 4 entry for the SMS provider note.
-- ------------------------------------------------------------
create table public.phone_otp_verifications (
  id uuid primary key default uuid_generate_v4(),
  phone text not null,
  code_hash text not null,
  attempts integer not null default 0,
  verified boolean not null default false,
  verified_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index idx_phone_otp_phone on public.phone_otp_verifications (phone, created_at desc);

alter table public.phone_otp_verifications enable row level security;
-- Intentionally zero policies: RLS enabled with no policies means even
-- authenticated/anon roles get nothing — only the service role (which
-- bypasses RLS entirely) can touch this table.

-- ------------------------------------------------------------
-- SECTION 3: Live-validation RPCs (username / email / phone)
-- security definer + stable, callable by `anon` (registration happens
-- pre-auth) — each returns a bare boolean, never row data, so it
-- can't be used to enumerate other users' details.
-- ------------------------------------------------------------
create or replace function public.check_username_available(p_username text)
returns boolean
language sql
security definer
stable
as $$
  select not exists (
    select 1 from public.profiles where lower(username) = lower(p_username)
  );
$$;

create or replace function public.check_phone_available(p_phone text)
returns boolean
language sql
security definer
stable
as $$
  select not exists (
    select 1 from public.profiles where phone = p_phone
  );
$$;

-- Reads auth.users — works because this function is owned by the
-- migration-running role (the default Supabase "postgres" role in the
-- SQL editor / CLI), which has SELECT on auth.users; security definer
-- means callers run with that owner's privileges, not their own.
create or replace function public.check_email_available(p_email text)
returns boolean
language sql
security definer
stable
as $$
  select not exists (
    select 1 from auth.users where lower(email) = lower(p_email)
  );
$$;

grant execute on function public.check_username_available(text) to anon, authenticated;
grant execute on function public.check_phone_available(text) to anon, authenticated;
grant execute on function public.check_email_available(text) to anon, authenticated;

-- ------------------------------------------------------------
-- SECTION 4: handle_new_user — redefined (same trigger, same
-- signature) to also consume gender/full_name from signup metadata
-- and to consume a verified phone OTP row, single-use, if one exists.
-- This is an additive migration overriding a Phase 0 function, per
-- docs/02-FOLDER-STRUCTURE.md's "migrations are additive" rule and
-- NFR-7 (signature unchanged — only behavior extended).
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
declare
  v_phone text;
  v_otp_row public.phone_otp_verifications%rowtype;
begin
  v_phone := new.raw_user_meta_data->>'phone';

  insert into public.profiles (id, username, avatar_url, gender, full_name, phone, phone_verified)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)) || '_' || substr(new.id::text, 1, 4),
    new.raw_user_meta_data->>'avatar_url',
    nullif(new.raw_user_meta_data->>'gender', '')::gender_type,
    nullif(new.raw_user_meta_data->>'full_name', ''),
    null,   -- phone is only ever set below, from a verified OTP row, never trusted from metadata directly
    false
  );

  if v_phone is not null then
    select * into v_otp_row
    from public.phone_otp_verifications
    where phone = v_phone
      and verified = true
      and verified_at > now() - interval '30 minutes'
    order by verified_at desc
    limit 1;

    if found then
      update public.profiles set phone = v_phone, phone_verified = true where id = new.id;
      -- Single-use: consume it so the same verification can't be
      -- replayed for a second account.
      delete from public.phone_otp_verifications where id = v_otp_row.id;
    end if;
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- ------------------------------------------------------------
-- SECTION 5: Game settings (Alpha Score rules, streak rules) —
-- single-row config table, same pattern as site_settings (Phase 0),
-- fully admin-editable, never hardcoded in application code.
-- ------------------------------------------------------------
create table public.game_settings (
  id boolean primary key default true check (id),
  alpha_score_gain_per_100_correct numeric(5,2) not null default 10,
  alpha_score_loss_per_100_wrong numeric(5,2) not null default 10,
  streak_daily_question_target integer not null default 100,
  streak_free_monthly_revives integer not null default 4,
  streak_revive_price_coins integer not null default 50,
  streak_revive_max_monthly integer not null default 8,
  streak_revive_purchase_enabled boolean not null default true,
  xp_per_correct_answer integer not null default 10,
  xp_per_question_answered integer not null default 2,
  updated_at timestamptz not null default now()
);
insert into public.game_settings (id) values (true);

alter table public.game_settings enable row level security;

create policy "game_settings_select_all" on public.game_settings
  for select using (true);
create policy "game_settings_admin_update" on public.game_settings
  for update using (public.is_admin());

-- Tracks streak-revive usage per user per calendar month
-- (month stored as 'YYYY-MM' text for simple equality lookups).
create table public.streak_revives (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  month text not null,
  free_used integer not null default 0,
  purchased_used integer not null default 0,
  unique (user_id, month)
);

alter table public.streak_revives enable row level security;

create policy "streak_revives_own_select" on public.streak_revives
  for select using (auth.uid() = user_id or public.is_admin());

-- ------------------------------------------------------------
-- SECTION 6: Achievements — extend (Phase 0 table already exists:
-- code, title, description, icon, threshold). Add category, hidden
-- flag, a flexible jsonb requirement, and rewards. `threshold` is kept
-- for backward compatibility but superseded by `requirement` going
-- forward — new achievements should always set `requirement`.
-- ------------------------------------------------------------
create type achievement_category as enum
  ('practice', 'streak', 'xp', 'coins', 'level', 'prestige', 'accuracy', 'collections', 'hidden', 'secret');

alter table public.achievements
  add column category achievement_category not null default 'practice',
  add column is_hidden boolean not null default false,
  add column requirement jsonb not null default '{}'::jsonb,
  add column xp_reward integer not null default 0,
  add column coin_reward integer not null default 0;

alter table public.user_achievements
  add column progress_current numeric not null default 0;

-- ------------------------------------------------------------
-- SECTION 7: Notifications
-- ------------------------------------------------------------
create type notification_type as enum
  ('achievement_unlocked', 'level_up', 'review_reminder', 'streak_reminder', 'admin_announcement', 'reward_collected');

create table public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  body text,
  is_read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_notifications_user on public.notifications (user_id, is_read, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications_own_select" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications_own_update" on public.notifications
  for update using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- SECTION 8: Achievement + notification helper, then record_answer
-- redefined (same signature as Phase 0 — see NFR-7) to add XP, Alpha
-- Score, the new 100-questions/day streak rule with auto-revives, and
-- achievement checks. Mistake-file and daily_progress bookkeeping is
-- copied through unchanged from the Phase 0 version.
-- ------------------------------------------------------------
create or replace function public.notify(
  p_user_id uuid, p_type notification_type, p_title text, p_body text default null, p_metadata jsonb default '{}'::jsonb
) returns void as $$
begin
  insert into public.notifications (user_id, type, title, body, metadata)
  values (p_user_id, p_type, p_title, p_body, p_metadata);
end;
$$ language plpgsql security definer;

create or replace function public.check_and_award_achievements(p_user_id uuid)
returns void as $$
declare
  ach record;
  v_profile public.profiles%rowtype;
  v_progress numeric;
  v_target numeric;
  v_met boolean;
begin
  select * into v_profile from public.profiles where id = p_user_id;
  if not found then return; end if;

  for ach in select * from public.achievements loop
    v_target := coalesce((ach.requirement->>'value')::numeric, ach.threshold, 0);
    if v_target <= 0 then continue; end if;

    v_progress := case ach.requirement->>'type'
      when 'questions_solved' then (v_profile.total_correct + v_profile.total_wrong)
      when 'correct_answers' then v_profile.total_correct
      when 'streak_days' then v_profile.study_streak
      when 'xp' then v_profile.xp
      when 'coins' then v_profile.alpha_coins
      when 'level' then v_profile.level
      when 'prestige' then v_profile.prestige
      when 'alpha_score' then v_profile.alpha_score
      else null
    end;
    if v_progress is null then continue; end if;

    v_met := v_progress >= v_target;

    insert into public.user_achievements (user_id, achievement_id, progress_current, earned_at)
    values (p_user_id, ach.id, least(v_progress, v_target), case when v_met then now() else null end)
    on conflict (user_id, achievement_id) do update
      set progress_current = least(excluded.progress_current, v_target),
          earned_at = coalesce(public.user_achievements.earned_at, excluded.earned_at)
    where public.user_achievements.earned_at is null;

    if v_met then
      -- Only notify + grant rewards the first time this row transitions to earned.
      if exists (
        select 1 from public.user_achievements
        where user_id = p_user_id and achievement_id = ach.id and earned_at is not null
          and earned_at > now() - interval '5 seconds'
      ) then
        update public.profiles
        set xp = xp + ach.xp_reward, alpha_coins = alpha_coins + ach.coin_reward
        where id = p_user_id;

        perform public.notify(p_user_id, 'achievement_unlocked', ach.title, ach.description,
          jsonb_build_object('achievement_id', ach.id, 'icon', ach.icon));
      end if;
    end if;
  end loop;
end;
$$ language plpgsql security definer;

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
  v_settings public.game_settings%rowtype;
  v_today_answered integer;
  v_today_answered_before integer;
  v_streak_before integer;
  v_new_streak integer;
  v_level_before integer;
  v_level_after integer;
  v_month text := to_char(v_today, 'YYYY-MM');
  v_revive public.streak_revives%rowtype;
  v_revives_used integer;
  v_revives_available integer;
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

  select questions_answered into v_today_answered_before
  from public.daily_progress where user_id = auth.uid() and progress_date = v_today;
  v_today_answered_before := coalesce(v_today_answered_before, 0);

  insert into public.daily_progress (user_id, progress_date, questions_answered, goal_snapshot)
  values (auth.uid(), v_today, 1, coalesce(v_goal, 20))
  on conflict (user_id, progress_date)
  do update set questions_answered = public.daily_progress.questions_answered + 1
  returning questions_answered into v_today_answered;

  select * into v_settings from public.game_settings where id = true;

  select study_streak, level into v_streak_before, v_level_before from public.profiles where id = auth.uid();

  -- Streak only advances the moment today's count first crosses the
  -- daily target (Phase 4 rule) — not on every answer.
  v_new_streak := v_streak_before;
  if v_today_answered_before < v_settings.streak_daily_question_target
     and v_today_answered >= v_settings.streak_daily_question_target then

    select last_active_date into v_streak_before from public.profiles where id = auth.uid();

    if v_streak_before is not null and v_streak_before = v_today - interval '1 day' then
      v_new_streak := (select study_streak from public.profiles where id = auth.uid()) + 1;
    elsif v_streak_before is not null and v_streak_before < v_today - interval '1 day' then
      -- Gap detected: try to auto-consume a streak revive before resetting.
      select * into v_revive from public.streak_revives where user_id = auth.uid() and month = v_month;
      if not found then
        insert into public.streak_revives (user_id, month) values (auth.uid(), v_month)
        returning * into v_revive;
      end if;

      v_revives_used := v_revive.free_used + v_revive.purchased_used;
      v_revives_available := v_settings.streak_free_monthly_revives + v_revive.purchased_used;

      if v_revives_used < v_revives_available and v_revive.free_used < v_settings.streak_free_monthly_revives then
        update public.streak_revives set free_used = free_used + 1
        where user_id = auth.uid() and month = v_month;
        v_new_streak := (select study_streak from public.profiles where id = auth.uid()) + 1;
      else
        v_new_streak := 1;
      end if;
    else
      v_new_streak := 1;
    end if;
  end if;

  -- XP, coins-neutral, Alpha Score (deterministic from lifetime totals
  -- — never drifts regardless of call order), level, last_active_date.
  update public.profiles
  set total_correct = total_correct + (case when v_is_correct then 1 else 0 end),
      total_wrong = total_wrong + (case when v_is_correct then 0 else 1 end),
      xp = xp + v_settings.xp_per_question_answered + (case when v_is_correct then v_settings.xp_per_correct_answer else 0 end),
      alpha_score = greatest(0, least(100,
        floor((total_correct + (case when v_is_correct then 1 else 0 end))::numeric / 100) * v_settings.alpha_score_gain_per_100_correct
        - floor((total_wrong + (case when v_is_correct then 0 else 1 end))::numeric / 100) * v_settings.alpha_score_loss_per_100_wrong
      )),
      study_streak = v_new_streak,
      longest_streak = greatest(longest_streak, v_new_streak),
      last_active_date = v_today,
      updated_at = now()
  where id = auth.uid();

  -- Simple, documented level formula: level = floor(xp / 500) + 1.
  update public.profiles set level = floor(xp::numeric / 500) + 1 where id = auth.uid();
  select level into v_level_after from public.profiles where id = auth.uid();

  if v_level_after > v_level_before then
    perform public.notify(auth.uid(), 'level_up', 'وصلت للمستوى ' || v_level_after, null,
      jsonb_build_object('level', v_level_after));
  end if;

  perform public.check_and_award_achievements(auth.uid());

  return jsonb_build_object('is_correct', v_is_correct, 'streak', v_new_streak, 'level', v_level_after);
end;
$$ language plpgsql security definer;

-- ------------------------------------------------------------
-- SECTION 9: Public profile search + leaderboards
--
-- profiles RLS (Phase 0) only allows a user to see their own row or
-- the admin to see any row — correct for privacy, but leaderboards
-- and user search need *some* cross-user visibility. Rather than
-- loosen the table's RLS (which would also expose phone/gender/email
-- proximity data), these are security-definer functions that return
-- only an explicit, curated column list. This is the same "RPC as the
-- safe boundary" pattern used throughout the project.
-- ------------------------------------------------------------
create or replace function public.search_public_profiles(
  p_query text default '',
  p_min_level integer default null,
  p_min_prestige integer default null,
  p_limit integer default 20
)
returns table (
  id uuid, username text, avatar_url text, avatar_character text, level integer,
  prestige integer, xp integer, alpha_score numeric, alpha_coins integer,
  current_frame text, current_title text, name_color text
)
language sql
security definer
stable
as $$
  select p.id, p.username, p.avatar_url, p.avatar_character, p.level, p.prestige, p.xp,
         p.alpha_score, p.alpha_coins, p.current_frame, p.current_title, p.name_color
  from public.profiles p
  where p.status = 'active'
    and (p_query = '' or p.username ilike '%' || p_query || '%')
    and (p_min_level is null or p.level >= p_min_level)
    and (p_min_prestige is null or p.prestige >= p_min_prestige)
  order by p.level desc, p.xp desc
  limit least(p_limit, 50);
$$;

grant execute on function public.search_public_profiles(text, integer, integer, integer) to authenticated;

-- metric: 'xp' | 'alpha_score' | 'alpha_coins' | 'questions_solved' | 'streak' | 'accuracy' | 'prestige'
-- period: 'all_time' | 'weekly' | 'monthly'
create or replace function public.get_leaderboard(p_metric text, p_period text default 'all_time', p_limit integer default 50)
returns table (
  rank bigint, id uuid, username text, avatar_url text, avatar_character text,
  level integer, prestige integer, value numeric
)
language plpgsql
security definer
stable
as $$
declare
  v_since date;
begin
  v_since := case p_period
    when 'weekly' then current_date - interval '7 days'
    when 'monthly' then current_date - interval '30 days'
    else '1970-01-01'
  end;

  if p_metric in ('xp', 'alpha_score', 'alpha_coins', 'prestige') and p_period = 'all_time' then
    -- Lifetime cumulative stats: read straight from profiles.
    return query
      select row_number() over (order by
               case p_metric
                 when 'xp' then p.xp
                 when 'alpha_score' then p.alpha_score
                 when 'alpha_coins' then p.alpha_coins
                 when 'prestige' then p.prestige
               end desc) as rank,
             p.id, p.username, p.avatar_url, p.avatar_character, p.level, p.prestige,
             (case p_metric
               when 'xp' then p.xp
               when 'alpha_score' then p.alpha_score
               when 'alpha_coins' then p.alpha_coins
               when 'prestige' then p.prestige
             end)::numeric as value
      from public.profiles p
      where p.status = 'active'
      order by value desc
      limit p_limit;

  elsif p_metric = 'streak' then
    return query
      select row_number() over (order by p.study_streak desc) as rank,
             p.id, p.username, p.avatar_url, p.avatar_character, p.level, p.prestige,
             p.study_streak::numeric as value
      from public.profiles p
      where p.status = 'active'
      order by value desc
      limit p_limit;

  elsif p_metric = 'questions_solved' then
    return query
      select row_number() over (order by count(a.id) desc) as rank,
             p.id, p.username, p.avatar_url, p.avatar_character, p.level, p.prestige,
             count(a.id)::numeric as value
      from public.profiles p
      join public.answers a on a.user_id = p.id and a.answered_at >= v_since
      where p.status = 'active'
      group by p.id
      order by value desc
      limit p_limit;

  elsif p_metric = 'accuracy' then
    return query
      select row_number() over (order by (sum(case when a.is_correct then 1 else 0 end)::numeric / count(a.id)) desc) as rank,
             p.id, p.username, p.avatar_url, p.avatar_character, p.level, p.prestige,
             round(sum(case when a.is_correct then 1 else 0 end)::numeric / count(a.id) * 100, 1) as value
      from public.profiles p
      join public.answers a on a.user_id = p.id and a.answered_at >= v_since
      where p.status = 'active'
      group by p.id
      having count(a.id) >= 10 -- minimum sample so a single lucky answer can't hit #1
      order by value desc
      limit p_limit;

  else
    raise exception 'Unknown leaderboard metric: %', p_metric;
  end if;
end;
$$;

grant execute on function public.get_leaderboard(text, text, integer) to authenticated;

-- ------------------------------------------------------------
-- SECTION 10: Statistics page RPC (self only — no security-definer
-- cross-user concern here since it's scoped to auth.uid() throughout)
-- ------------------------------------------------------------
create or replace function public.get_user_statistics()
returns jsonb
language plpgsql
security definer
stable
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  select jsonb_build_object(
    'total_answered', count(*),
    'total_correct', count(*) filter (where is_correct),
    'total_wrong', count(*) filter (where not is_correct),
    'avg_time_seconds', round(avg(time_taken_seconds)::numeric, 1),
    'total_time_seconds', coalesce(sum(time_taken_seconds), 0),
    'by_difficulty', (
      select jsonb_object_agg(q.difficulty, stats) from (
        select q2.difficulty,
               jsonb_build_object(
                 'total', count(*),
                 'correct', count(*) filter (where a2.is_correct),
                 'accuracy', round(count(*) filter (where a2.is_correct)::numeric / count(*) * 100, 1)
               ) as stats
        from public.answers a2
        join public.questions q2 on q2.id = a2.question_id
        where a2.user_id = v_uid
        group by q2.difficulty
      ) q
    ),
    'by_section', (
      select jsonb_agg(x) from (
        select s.id as section_id, s.title, count(*) as attempts,
               count(*) filter (where a3.is_correct) as correct,
               round(count(*) filter (where a3.is_correct)::numeric / count(*) * 100, 1) as accuracy
        from public.answers a3
        join public.questions q3 on q3.id = a3.question_id
        join public.sections s on s.id = q3.section_id
        where a3.user_id = v_uid
        group by s.id, s.title
        order by attempts desc
      ) x
    )
  ) into v_result
  from public.answers
  where user_id = v_uid;

  return coalesce(v_result, '{}'::jsonb);
end;
$$;

grant execute on function public.get_user_statistics() to authenticated;

-- ------------------------------------------------------------
-- SECTION 11: Achievements with per-user progress (self only)
-- ------------------------------------------------------------
create or replace function public.get_achievements_with_progress()
returns table (
  id uuid, code text, title text, description text, icon text, category achievement_category,
  is_hidden boolean, requirement jsonb, xp_reward integer, coin_reward integer,
  progress_current numeric, progress_target numeric, earned_at timestamptz
)
language sql
security definer
stable
as $$
  select a.id, a.code, a.title, a.description, a.icon, a.category, a.is_hidden, a.requirement,
         a.xp_reward, a.coin_reward,
         coalesce(ua.progress_current, 0) as progress_current,
         coalesce((a.requirement->>'value')::numeric, a.threshold, 0) as progress_target,
         ua.earned_at
  from public.achievements a
  left join public.user_achievements ua on ua.achievement_id = a.id and ua.user_id = auth.uid()
  -- Secret/hidden achievements are only returned once earned, so they
  -- can't be reverse-engineered from the list itself.
  where a.is_hidden = false or ua.earned_at is not null
  order by (ua.earned_at is not null) desc, a.category, a.title;
$$;

grant execute on function public.get_achievements_with_progress() to authenticated;

-- ------------------------------------------------------------
-- SECTION 12: Streak revive purchase (self-service, coin-gated,
-- fully governed by game_settings so the admin controls price/limits)
-- ------------------------------------------------------------
create or replace function public.buy_streak_revive()
returns jsonb
language plpgsql
security definer
as $$
declare
  v_settings public.game_settings%rowtype;
  v_month text := to_char(current_date, 'YYYY-MM');
  v_revive public.streak_revives%rowtype;
  v_coins integer;
begin
  select * into v_settings from public.game_settings where id = true;
  if not v_settings.streak_revive_purchase_enabled then
    raise exception 'شراء إحياء التتابع غير متاح حالياً';
  end if;

  select * into v_revive from public.streak_revives where user_id = auth.uid() and month = v_month;
  if not found then
    insert into public.streak_revives (user_id, month) values (auth.uid(), v_month) returning * into v_revive;
  end if;

  if v_revive.free_used + v_revive.purchased_used >= v_settings.streak_revive_max_monthly then
    raise exception 'تم الوصول للحد الأقصى الشهري لإحياء التتابع';
  end if;

  select alpha_coins into v_coins from public.profiles where id = auth.uid();
  if v_coins < v_settings.streak_revive_price_coins then
    raise exception 'رصيد العملات غير كافٍ';
  end if;

  update public.profiles set alpha_coins = alpha_coins - v_settings.streak_revive_price_coins where id = auth.uid();
  update public.streak_revives set purchased_used = purchased_used + 1
  where user_id = auth.uid() and month = v_month;

  perform public.notify(auth.uid(), 'reward_collected', 'تم شراء إحياء تتابع', null, '{}'::jsonb);

  return jsonb_build_object('success', true);
end;
$$;

grant execute on function public.buy_streak_revive() to authenticated;

-- ------------------------------------------------------------
-- SECTION 13: Admin-only private user details (email/phone/gender/
-- verification/registration date/last login/status) — the ONLY path
-- that ever surfaces these fields together, and only to super_admin.
-- ------------------------------------------------------------
create or replace function public.admin_get_user_details(p_user_id uuid)
returns jsonb
language plpgsql
security definer
stable
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only the super admin may view private user details';
  end if;

  select jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'email', u.email,
    'phone', p.phone,
    'phone_verified', p.phone_verified,
    'gender', p.gender,
    'status', p.status,
    'created_at', u.created_at,
    'last_login', p.last_login
  ) into v_result
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = p_user_id;

  return v_result;
end;
$$;

grant execute on function public.admin_get_user_details(uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 14: Missing admin write policies (achievements update/
-- delete — Phase 0 only had insert; requirements editing needs update)
-- ------------------------------------------------------------
create policy "achievements_admin_update" on public.achievements
  for update using (public.is_admin());
create policy "achievements_admin_delete" on public.achievements
  for delete using (public.is_admin());
create policy "streak_revives_admin_update" on public.streak_revives
  for update using (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 15: complete_phone_verification — for accounts created via
-- a path that bypasses the signUp metadata trigger (e.g. Google OAuth,
-- which creates the profiles row with no phone). Lets an already
-- -authenticated user attach a verified phone to their own account
-- post-signup, consuming the OTP row the same single-use way.
-- ------------------------------------------------------------
create or replace function public.complete_phone_verification(p_phone text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_otp_row public.phone_otp_verifications%rowtype;
begin
  select * into v_otp_row
  from public.phone_otp_verifications
  where phone = p_phone
    and verified = true
    and verified_at > now() - interval '30 minutes'
  order by verified_at desc
  limit 1;

  if not found then
    raise exception 'لم يتم التحقق من هذا الرقم بعد';
  end if;

  update public.profiles set phone = p_phone, phone_verified = true where id = auth.uid();
  delete from public.phone_otp_verifications where id = v_otp_row.id;

  return jsonb_build_object('success', true);
end;
$$;

grant execute on function public.complete_phone_verification(text) to authenticated;

-- ------------------------------------------------------------
-- SECTION 16: Cosmetic catalog — profile customization options
-- (character / frame / background / title / effect) are entirely
-- database-driven per requirement; nothing is hardcoded in the
-- frontend. Admin manages the catalog; min_level gates unlocks.
-- ------------------------------------------------------------
create type cosmetic_type as enum ('character', 'frame', 'background', 'title', 'effect');

create table public.cosmetic_items (
  id uuid primary key default uuid_generate_v4(),
  type cosmetic_type not null,
  key text not null,
  label text not null,
  preview text,           -- emoji, short glyph, or CSS class name — kept generic on purpose
  min_level integer not null default 1,
  is_active boolean not null default true,
  unique (type, key)
);

alter table public.cosmetic_items enable row level security;

create policy "cosmetic_items_select_active" on public.cosmetic_items
  for select using (is_active = true or public.is_admin());
create policy "cosmetic_items_admin_write" on public.cosmetic_items
  for insert with check (public.is_admin());
create policy "cosmetic_items_admin_update" on public.cosmetic_items
  for update using (public.is_admin());
create policy "cosmetic_items_admin_delete" on public.cosmetic_items
  for delete using (public.is_admin());

-- Seed a minimal default catalog so the customization UI isn't empty
-- on a fresh install; the admin can add/edit/remove all of this later.
insert into public.cosmetic_items (type, key, label, preview, min_level) values
  ('character', 'default', 'افتراضي', '🎓', 1),
  ('character', 'fox', 'ثعلب', '🦊', 1),
  ('character', 'owl', 'بومة', '🦉', 5),
  ('character', 'lion', 'أسد', '🦁', 15),
  ('frame', 'default', 'بدون إطار', 'none', 1),
  ('frame', 'gold', 'إطار ذهبي', 'gold', 10),
  ('background', 'default', 'خلفية افتراضية', 'default', 1),
  ('background', 'stars', 'نجوم', 'stars', 8),
  ('title', 'newcomer', 'عضو جديد', null, 1),
  ('title', 'achiever', 'منجز', null, 20),
  ('effect', 'none', 'بدون تأثير', 'none', 1),
  ('effect', 'glow', 'توهج ذهبي', 'glow', 25);
