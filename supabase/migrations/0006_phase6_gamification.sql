-- ============================================================
-- Alpha.Qudrat — Migration 0006 (Phase 6: Gamification, Economy,
-- Shop, Customization)
-- Additive only. Run after 0005_phase5_polish.sql.
--
-- SCOPE NOTE (see docs/08-CHANGELOG.md Phase 6 entry): the "Animal
-- System" section of this phase's brief asks for a standing, rigged
-- game character with idle/blink/tail/ear/level-up/box-opening
-- animations. That requires actual character art (spritesheets or
-- Lottie/Rive files) — an illustration/animation asset pipeline, not
-- something a code-only migration or component can produce. This
-- migration builds the complete data model (catalog, rarities,
-- variants, unlock conditions, ownership) so the feature is real and
-- ready the moment real art assets exist; the frontend renders a
-- tasteful CSS-animated placeholder in the meantime.
-- ============================================================

-- ------------------------------------------------------------
-- SECTION 1: Extend `difficulty` with 'very_hard' (Phase 0 enum,
-- used by questions.difficulty). Additive enum value.
-- ------------------------------------------------------------
alter type difficulty add value if not exists 'very_hard';

-- ------------------------------------------------------------
-- SECTION 2: profiles — Phase 6 additions (theme, ambient effect,
-- lifetime coin tracking for variant unlocks, prestige display cache)
-- ------------------------------------------------------------
alter table public.profiles
  add column theme_key text not null default 'black_gold',
  add column ambient_effect_key text not null default 'none',
  add column ambient_intensity text not null default 'medium' check (ambient_intensity in ('low', 'medium', 'high')),
  add column lifetime_coins_earned integer not null default 0,
  add column animal_variant text not null default 'default' check (animal_variant in ('default', 'golden', 'crystal')),
  add column name_effect_key text,
  add column name_effect_expires_at timestamptz;

-- ------------------------------------------------------------
-- SECTION 3: game_settings — Phase 6 additions (per-difficulty XP,
-- bonus rules, coin rewards, weekly goal, level cap). Existing Phase 4
-- columns (alpha_score rules, streak rules, xp_per_* ) are untouched;
-- xp_per_correct_answer/xp_per_question_answered remain as a fallback
-- the redefined record_answer no longer uses directly for the
-- per-difficulty path, but the columns stay for backward compatibility
-- with anything still reading them.
-- ------------------------------------------------------------
alter table public.game_settings
  add column xp_easy integer not null default 10,
  add column xp_medium integer not null default 20,
  add column xp_hard integer not null default 35,
  add column xp_very_hard integer not null default 50,
  add column xp_bonus_fast_solve_pct integer not null default 20,       -- bonus % if solved under fast_solve_seconds
  add column xp_bonus_fast_solve_seconds integer not null default 15,
  add column xp_bonus_streak_pct integer not null default 10,           -- bonus % per 5 correct in a row, capped
  add column xp_bonus_streak_cap_pct integer not null default 50,
  add column coins_per_question integer not null default 2,
  add column coins_per_correct integer not null default 5,
  add column coins_daily_goal_bonus integer not null default 30,
  add column coins_weekly_goal_bonus integer not null default 150,
  add column weekly_goal_questions integer not null default 500,
  add column level_cap integer not null default 100,
  add column surprise_reward_min_gap integer not null default 5,
  add column surprise_reward_max_gap integer not null default 30,
  add column variant_unlock_solved_threshold integer not null default 5000,
  add column variant_unlock_coins_threshold integer not null default 5000;

-- ------------------------------------------------------------
-- SECTION 4: Platform themes (database-driven, admin-manageable —
-- nothing hardcoded in the frontend). Seeded with the 10 from the brief.
-- ------------------------------------------------------------
create table public.platform_themes (
  key text primary key,
  label text not null,
  icon text,
  colors jsonb not null,   -- { primary, background, surface } hex values
  order_index integer not null default 0,
  is_active boolean not null default true
);

insert into public.platform_themes (key, label, icon, colors, order_index) values
  ('black_gold', 'أسود وذهبي', '🖤', '{"primary":"#D4AF37","background":"#050505","surface":"#0D0D0D"}', 1),
  ('white_gold', 'أبيض وذهبي', '🤍', '{"primary":"#B8912A","background":"#F5F3EE","surface":"#FFFFFF"}', 2),
  ('navy_gold', 'كحلي وذهبي', '🔵', '{"primary":"#D4AF37","background":"#050912","surface":"#0B1120"}', 3),
  ('emerald_gold', 'زمردي وذهبي', '🟢', '{"primary":"#D4AF37","background":"#04100A","surface":"#0A1F14"}', 4),
  ('purple_gold', 'بنفسجي ملكي وذهبي', '🟣', '{"primary":"#D4AF37","background":"#0C0714","surface":"#160D24"}', 5),
  ('burgundy_gold', 'عنابي وذهبي', '🔴', '{"primary":"#D4AF37","background":"#100405","surface":"#1F0A0C"}', 6),
  ('teal_gold', 'فيروزي وذهبي', '🌊', '{"primary":"#D4AF37","background":"#04100E","surface":"#0A1F1B"}', 7),
  ('graphite_gold', 'رمادي جرافيت وذهبي', '⚫', '{"primary":"#D4AF37","background":"#0A0A0B","surface":"#141416"}', 8),
  ('midnight_gold', 'أزرق منتصف الليل وذهبي', '🌌', '{"primary":"#D4AF37","background":"#03040C","surface":"#080A1A"}', 9),
  ('chocolate_gold', 'بني شوكولاتة وذهبي', '🟤', '{"primary":"#D4AF37","background":"#0F0806","surface":"#1C120D"}', 10);

alter table public.platform_themes enable row level security;
create policy "platform_themes_select" on public.platform_themes for select using (is_active = true or public.is_admin());
create policy "platform_themes_admin_write" on public.platform_themes for insert with check (public.is_admin());
create policy "platform_themes_admin_update" on public.platform_themes for update using (public.is_admin());
create policy "platform_themes_admin_delete" on public.platform_themes for delete using (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 5: Ambient effects (same pattern)
-- ------------------------------------------------------------
create table public.ambient_effects (
  key text primary key,
  label text not null,
  icon text,
  order_index integer not null default 0,
  is_active boolean not null default true
);

insert into public.ambient_effects (key, label, icon, order_index) values
  ('none', 'بدون تأثير', '🚫', 0),
  ('gold_particles', 'جزيئات ذهبية', '✨', 1),
  ('rain', 'مطر', '🌧', 2),
  ('snow', 'ثلج', '❄', 3),
  ('stars', 'نجوم', '🌌', 4),
  ('falling_leaves', 'أوراق متساقطة', '🍂', 5),
  ('fog', 'ضباب', '🌫', 6);

alter table public.ambient_effects enable row level security;
create policy "ambient_effects_select" on public.ambient_effects for select using (is_active = true or public.is_admin());
create policy "ambient_effects_admin_write" on public.ambient_effects for insert with check (public.is_admin());
create policy "ambient_effects_admin_update" on public.ambient_effects for update using (public.is_admin());
create policy "ambient_effects_admin_delete" on public.ambient_effects for delete using (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 6: cosmetic_items — extend for the full Alpha Shop economy.
-- Phase 4 columns (type, key, label, preview, min_level, is_active)
-- are untouched; existing seeded rows keep working exactly as before
-- (price_coins defaults to 0 = still free/level-gated, same as Phase 4).
-- ------------------------------------------------------------
alter type cosmetic_type add value if not exists 'chat_theme';
alter type cosmetic_type add value if not exists 'emoji_pack';
alter type cosmetic_type add value if not exists 'name_effect';

create type item_rarity as enum ('common', 'uncommon', 'rare', 'epic', 'legendary', 'special');

alter table public.cosmetic_items
  add column rarity item_rarity not null default 'common',
  add column price_coins integer not null default 0,
  add column sale_price_coins integer,
  add column sale_starts_at timestamptz,
  add column sale_ends_at timestamptz,
  add column is_limited boolean not null default false,
  add column is_seasonal boolean not null default false,
  add column supports_variants boolean not null default false,  -- animals only
  add column duration_days integer,                             -- name_effect items only
  add column bundle_id uuid;

create table public.shop_bundles (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  price_coins integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.cosmetic_items
  add constraint cosmetic_items_bundle_fk foreign key (bundle_id) references public.shop_bundles(id) on delete set null;

alter table public.shop_bundles enable row level security;
create policy "shop_bundles_select" on public.shop_bundles for select using (is_active = true or public.is_admin());
create policy "shop_bundles_admin_all" on public.shop_bundles for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 7: Ownership — what each user actually owns, distinct from
-- the Phase 4 free/level-gated equip path (price_coins = 0 items are
-- still equippable by level alone, no inventory row needed).
-- ------------------------------------------------------------
create type acquisition_source as enum
  ('shop_purchase', 'random_box', 'achievement', 'admin_grant', 'surprise_reward', 'bundle');

create table public.user_inventory (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.cosmetic_items(id) on delete cascade,
  source acquisition_source not null,
  acquired_at timestamptz not null default now(),
  expires_at timestamptz,   -- name_effect items
  unique (user_id, item_id)
);

create index idx_inventory_user on public.user_inventory (user_id);

alter table public.user_inventory enable row level security;
create policy "inventory_own_select" on public.user_inventory for select using (auth.uid() = user_id or public.is_admin());

-- ------------------------------------------------------------
-- SECTION 8: Random Box — cost + tiered drop rates, fully admin
-- editable, defaults exactly matching the brief.
-- ------------------------------------------------------------
create table public.random_boxes (
  id uuid primary key default uuid_generate_v4(),
  name text not null default 'صندوق ألفا العشوائي',
  cost_coins integer not null default 200,
  is_active boolean not null default true
);
insert into public.random_boxes (name) values ('صندوق ألفا العشوائي');

create table public.random_box_tiers (
  id uuid primary key default uuid_generate_v4(),
  box_id uuid not null references public.random_boxes(id) on delete cascade,
  min_value integer not null,
  max_value integer not null,
  probability_pct numeric(5,2) not null,
  check (max_value >= min_value)
);

insert into public.random_box_tiers (box_id, min_value, max_value, probability_pct)
select id, 100, 300, 90 from public.random_boxes
union all
select id, 0, 99, 5 from public.random_boxes
union all
select id, 301, 500, 3 from public.random_boxes
union all
select id, 501, 1000, 2 from public.random_boxes;

alter table public.random_boxes enable row level security;
alter table public.random_box_tiers enable row level security;
create policy "random_boxes_select" on public.random_boxes for select using (true);
create policy "random_boxes_admin_write" on public.random_boxes for insert with check (public.is_admin());
create policy "random_boxes_admin_update" on public.random_boxes for update using (public.is_admin());
create policy "random_box_tiers_select" on public.random_box_tiers for select using (true);
create policy "random_box_tiers_admin_all" on public.random_box_tiers for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 9: Surprise Rewards — pool + per-user-per-day trigger state
-- ------------------------------------------------------------
create type surprise_reward_type as enum ('coins', 'item');

create table public.surprise_reward_pool (
  id uuid primary key default uuid_generate_v4(),
  type surprise_reward_type not null,
  coin_amount integer,             -- when type = coins
  item_id uuid references public.cosmetic_items(id),  -- when type = item
  weight integer not null default 1,
  is_active boolean not null default true,
  check ((type = 'coins' and coin_amount is not null) or (type = 'item' and item_id is not null))
);

create table public.user_surprise_state (
  user_id uuid not null references public.profiles(id) on delete cascade,
  progress_date date not null default current_date,
  questions_since_trigger integer not null default 0,
  next_trigger_at integer not null default 10,   -- randomized gap, reset daily
  primary key (user_id, progress_date)
);

alter table public.surprise_reward_pool enable row level security;
alter table public.user_surprise_state enable row level security;
create policy "surprise_pool_select" on public.surprise_reward_pool for select using (true);
create policy "surprise_pool_admin_all" on public.surprise_reward_pool for all using (public.is_admin()) with check (public.is_admin());
create policy "surprise_state_own_select" on public.user_surprise_state for select using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- SECTION 10: Alpha Bot — admin-managed motivational message bank.
-- Never explains solutions; enforced by convention (admin-authored
-- content) plus a UI that never shows the bot alongside the
-- explanation panel's "why" text.
-- ------------------------------------------------------------
create type bot_message_kind as enum ('correct', 'wrong');

create table public.bot_messages (
  id uuid primary key default uuid_generate_v4(),
  kind bot_message_kind not null,
  category text not null default 'general',
  message text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.bot_messages (kind, category, message) values
  ('correct', 'general', 'أحسنت! استمر بهذا التركيز 🔥'),
  ('correct', 'general', 'إجابة ممتازة، أنت في تحسّن مستمر ✨'),
  ('correct', 'streak', 'سلسلة رائعة من الإجابات الصحيحة! لا تتوقف 🚀'),
  ('wrong', 'general', 'لا بأس، كل خطأ خطوة نحو الفهم. راجع الفكرة وحاول مجدداً 💪'),
  ('wrong', 'general', 'قريب جداً! خذ نفساً وأعد التركيز في السؤال القادم 🌟'),
  ('wrong', 'encouragement', 'الأخطاء جزء من التعلم — استمر ولا تستسلم 🙌');

alter table public.bot_messages enable row level security;
create policy "bot_messages_select_active" on public.bot_messages for select using (is_active = true or public.is_admin());
create policy "bot_messages_admin_write" on public.bot_messages for insert with check (public.is_admin());
create policy "bot_messages_admin_update" on public.bot_messages for update using (public.is_admin());
create policy "bot_messages_admin_delete" on public.bot_messages for delete using (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 11: Prestige style rules — "unlimited prestiges" can't each
-- have a hand-authored row forever, so a small admin-editable palette
-- cycles/scales: prestige N uses rule row (N - 1) % row_count, with
-- `tier_multiplier` letting higher cycles look progressively more
-- elaborate (e.g. brighter glow) without needing infinite rows.
-- ------------------------------------------------------------
create table public.prestige_style_rules (
  id uuid primary key default uuid_generate_v4(),
  order_index integer not null unique,
  badge_icon text not null,
  name_style text not null,      -- CSS class name / token, interpreted by the frontend
  border_style text not null,
  is_active boolean not null default true
);

insert into public.prestige_style_rules (order_index, badge_icon, name_style, border_style) values
  (0, '🥉', 'prestige-bronze', 'border-bronze'),
  (1, '🥈', 'prestige-silver', 'border-silver'),
  (2, '🥇', 'prestige-gold', 'border-gold'),
  (3, '💎', 'prestige-diamond', 'border-diamond'),
  (4, '👑', 'prestige-crown', 'border-crown');

alter table public.prestige_style_rules enable row level security;
create policy "prestige_rules_select" on public.prestige_style_rules for select using (true);
create policy "prestige_rules_admin_all" on public.prestige_style_rules for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- SECTION 12: Small dedup columns so daily/weekly goal coin bonuses
-- are only ever granted once per period.
-- ------------------------------------------------------------
alter table public.daily_progress add column goal_bonus_awarded boolean not null default false;
alter table public.profiles add column last_weekly_bonus_week text;

alter table public.profiles add column current_correct_streak integer not null default 0;

-- ------------------------------------------------------------
-- SECTION 13: record_answer — redefined again (same signature as
-- Phase 0/4 — see NFR-7). Adds per-difficulty XP with bonuses, coin
-- economy, level/prestige cycling, daily/weekly goal bonuses, and
-- surprise reward rolls. Mistake-file, daily_progress, and streak-
-- revive logic are carried through unchanged from Phase 4/5.
-- ------------------------------------------------------------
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
  v_new_streak integer;
  v_month text := to_char(v_today, 'YYYY-MM');
  v_week text := to_char(v_today, 'IYYY-IW');
  v_revive public.streak_revives%rowtype;
  v_revives_used integer;
  v_revives_available integer;

  v_difficulty difficulty;
  v_base_xp integer;
  v_fast_bonus integer := 0;
  v_streak_bonus integer := 0;
  v_xp_gained integer := 0;
  v_coins_gained integer := 0;
  v_new_correct_streak integer;
  v_xp_before integer;
  v_xp_after integer;
  v_level_cap integer;
  v_raw_levels_after integer;
  v_level_before integer;
  v_prestige_before integer;
  v_level_after integer;
  v_prestige_after integer;
  v_last_active_date date;

  v_week_total integer;

  v_surprise_state public.user_surprise_state%rowtype;
  v_reward record;
  v_roll numeric;
  v_cumulative numeric := 0;
begin
  select is_correct into v_is_correct from public.choices where id = p_choice_id and question_id = p_question_id;
  if v_is_correct is null then
    raise exception 'Invalid choice for this question';
  end if;

  select difficulty into v_difficulty from public.questions where id = p_question_id;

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
  v_level_cap := v_settings.level_cap;

  -- ---- Streak (Phase 4/5 logic, corrected: v_last_active_date is a
  -- proper `date` variable — the Phase 4/5 version of this function
  -- reused an `integer` variable for both study_streak and
  -- last_active_date, which is a type mismatch bug; fixed here while
  -- already touching this function for the Phase 6 rewrite) ----
  select study_streak, last_active_date into v_new_streak, v_last_active_date from public.profiles where id = auth.uid();

  if v_today_answered_before < v_settings.streak_daily_question_target
     and v_today_answered >= v_settings.streak_daily_question_target then

    if v_last_active_date is not null and v_last_active_date = v_today - interval '1 day' then
      v_new_streak := v_new_streak + 1;
    elsif v_last_active_date is not null and v_last_active_date < v_today - interval '1 day' then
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
        v_new_streak := v_new_streak + 1;
      else
        v_new_streak := 1;
      end if;
    else
      v_new_streak := 1;
    end if;
  end if;

  -- ---- XP (Phase 6): per-difficulty, correct-only, with bonuses ----
  select xp, current_correct_streak, level, prestige into v_xp_before, v_new_correct_streak, v_level_before, v_prestige_before
  from public.profiles where id = auth.uid();

  if v_is_correct then
    v_base_xp := case v_difficulty
      when 'easy' then v_settings.xp_easy
      when 'medium' then v_settings.xp_medium
      when 'hard' then v_settings.xp_hard
      when 'very_hard' then v_settings.xp_very_hard
      else v_settings.xp_easy
    end;

    if p_time_taken is not null and p_time_taken <= v_settings.xp_bonus_fast_solve_seconds then
      v_fast_bonus := (v_base_xp * v_settings.xp_bonus_fast_solve_pct) / 100;
    end if;

    v_new_correct_streak := v_new_correct_streak + 1;
    v_streak_bonus := (v_base_xp * least(v_settings.xp_bonus_streak_cap_pct,
      (v_new_correct_streak / 5) * v_settings.xp_bonus_streak_pct)) / 100;

    v_xp_gained := v_base_xp + v_fast_bonus + v_streak_bonus;
    v_coins_gained := v_settings.coins_per_question + v_settings.coins_per_correct;
  else
    v_new_correct_streak := 0;
    v_xp_gained := 0;
    v_coins_gained := v_settings.coins_per_question;
  end if;

  v_xp_after := v_xp_before + v_xp_gained;

  -- Level/prestige cycle every `level_cap` levels (default 100), off
  -- the same 500-xp-per-level formula used since Phase 4 — recomputed
  -- deterministically from total xp each time, same pattern as Alpha
  -- Score, so it never drifts.
  v_raw_levels_after := floor(v_xp_after::numeric / 500) + 1;
  v_prestige_after := (v_raw_levels_after - 1) / v_level_cap;
  v_level_after := ((v_raw_levels_after - 1) % v_level_cap) + 1;

  update public.profiles
  set total_correct = total_correct + (case when v_is_correct then 1 else 0 end),
      total_wrong = total_wrong + (case when v_is_correct then 0 else 1 end),
      xp = v_xp_after,
      alpha_coins = alpha_coins + v_coins_gained,
      lifetime_coins_earned = lifetime_coins_earned + v_coins_gained,
      current_correct_streak = v_new_correct_streak,
      alpha_score = greatest(0, least(100,
        floor((total_correct + (case when v_is_correct then 1 else 0 end))::numeric / 100) * v_settings.alpha_score_gain_per_100_correct
        - floor((total_wrong + (case when v_is_correct then 0 else 1 end))::numeric / 100) * v_settings.alpha_score_loss_per_100_wrong
      )),
      study_streak = v_new_streak,
      longest_streak = greatest(longest_streak, v_new_streak),
      level = v_level_after,
      prestige = v_prestige_after,
      last_active_date = v_today,
      updated_at = now()
  where id = auth.uid();

  if v_level_after > v_level_before or v_prestige_after > v_prestige_before then
    perform public.notify(auth.uid(), 'level_up',
      case when v_prestige_after > v_prestige_before then 'ترقية Prestige ' || v_prestige_after || '!' else 'وصلت للمستوى ' || v_level_after end,
      null, jsonb_build_object('level', v_level_after, 'prestige', v_prestige_after));
  end if;

  -- ---- Daily goal coin bonus (once per day) ----
  if v_today_answered >= coalesce(v_goal, 20) and v_today_answered_before < coalesce(v_goal, 20) then
    update public.daily_progress set goal_bonus_awarded = true
    where user_id = auth.uid() and progress_date = v_today and goal_bonus_awarded = false;
    if found then
      update public.profiles set alpha_coins = alpha_coins + v_settings.coins_daily_goal_bonus,
        lifetime_coins_earned = lifetime_coins_earned + v_settings.coins_daily_goal_bonus
        where id = auth.uid();
      perform public.notify(auth.uid(), 'reward_collected', 'مكافأة الهدف اليومي',
        v_settings.coins_daily_goal_bonus || ' عملة ألفا', '{}'::jsonb);
    end if;
  end if;

  -- ---- Weekly goal coin bonus (once per ISO week) ----
  select coalesce(sum(questions_answered), 0) into v_week_total
  from public.daily_progress
  where user_id = auth.uid() and to_char(progress_date, 'IYYY-IW') = v_week;

  if v_week_total >= v_settings.weekly_goal_questions then
    update public.profiles set last_weekly_bonus_week = v_week
    where id = auth.uid() and coalesce(last_weekly_bonus_week, '') <> v_week;
    if found then
      update public.profiles set alpha_coins = alpha_coins + v_settings.coins_weekly_goal_bonus,
        lifetime_coins_earned = lifetime_coins_earned + v_settings.coins_weekly_goal_bonus
        where id = auth.uid();
      perform public.notify(auth.uid(), 'reward_collected', 'مكافأة الهدف الأسبوعي',
        v_settings.coins_weekly_goal_bonus || ' عملة ألفا', '{}'::jsonb);
    end if;
  end if;

  -- ---- Surprise rewards (after 100/day, random gaps) ----
  if v_today_answered >= v_settings.streak_daily_question_target then
    select * into v_surprise_state from public.user_surprise_state
    where user_id = auth.uid() and progress_date = v_today;

    if not found then
      insert into public.user_surprise_state (user_id, progress_date, questions_since_trigger, next_trigger_at)
      values (auth.uid(), v_today, 1,
        v_settings.surprise_reward_min_gap + floor(random() * (v_settings.surprise_reward_max_gap - v_settings.surprise_reward_min_gap + 1)))
      returning * into v_surprise_state;
    else
      update public.user_surprise_state
      set questions_since_trigger = questions_since_trigger + 1
      where user_id = auth.uid() and progress_date = v_today
      returning * into v_surprise_state;
    end if;

    if v_surprise_state.questions_since_trigger >= v_surprise_state.next_trigger_at then
      v_roll := random() * (select coalesce(sum(weight), 0) from public.surprise_reward_pool where is_active = true);
      v_cumulative := 0;

      for v_reward in select * from public.surprise_reward_pool where is_active = true order by id loop
        v_cumulative := v_cumulative + v_reward.weight;
        if v_roll <= v_cumulative then
          if v_reward.type = 'coins' then
            update public.profiles set alpha_coins = alpha_coins + v_reward.coin_amount,
              lifetime_coins_earned = lifetime_coins_earned + v_reward.coin_amount
              where id = auth.uid();
            perform public.notify(auth.uid(), 'reward_collected', 'مكافأة مفاجئة!',
              v_reward.coin_amount || ' عملة ألفا', '{}'::jsonb);
          else
            insert into public.user_inventory (user_id, item_id, source)
            values (auth.uid(), v_reward.item_id, 'surprise_reward')
            on conflict do nothing;
            perform public.notify(auth.uid(), 'reward_collected', 'مكافأة مفاجئة!', 'عنصر جديد في مخزونك', '{}'::jsonb);
          end if;
          exit;
        end if;
      end loop;

      update public.user_surprise_state
      set questions_since_trigger = 0,
          next_trigger_at = v_settings.surprise_reward_min_gap + floor(random() * (v_settings.surprise_reward_max_gap - v_settings.surprise_reward_min_gap + 1))
      where user_id = auth.uid() and progress_date = v_today;
    end if;
  end if;

  perform public.check_and_award_achievements(auth.uid());

  return jsonb_build_object(
    'is_correct', v_is_correct, 'streak', v_new_streak, 'level', v_level_after, 'prestige', v_prestige_after,
    'xp_gained', v_xp_gained, 'coins_gained', v_coins_gained,
    'leveled_up', v_level_after > v_level_before or v_prestige_after > v_prestige_before
  );
end;
$$ language plpgsql security definer;

-- ------------------------------------------------------------
-- SECTION 14: Shop — purchase, equip, admin grant/remove
-- ------------------------------------------------------------
create or replace function public.purchase_shop_item(p_item_id uuid)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_item public.cosmetic_items%rowtype;
  v_coins integer;
  v_price integer;
  v_now timestamptz := now();
begin
  select * into v_item from public.cosmetic_items where id = p_item_id and is_active = true;
  if not found then
    raise exception 'العنصر غير متاح';
  end if;

  if exists (select 1 from public.user_inventory where user_id = auth.uid() and item_id = p_item_id) then
    raise exception 'تمتلك هذا العنصر بالفعل';
  end if;

  v_price := case
    when v_item.sale_price_coins is not null
      and (v_item.sale_starts_at is null or v_now >= v_item.sale_starts_at)
      and (v_item.sale_ends_at is null or v_now <= v_item.sale_ends_at)
    then v_item.sale_price_coins
    else v_item.price_coins
  end;

  select alpha_coins into v_coins from public.profiles where id = auth.uid();
  if v_coins < v_price then
    raise exception 'رصيد العملات غير كافٍ';
  end if;

  update public.profiles set alpha_coins = alpha_coins - v_price where id = auth.uid();

  insert into public.user_inventory (user_id, item_id, source,
    expires_at)
  values (auth.uid(), p_item_id, 'shop_purchase',
    case when v_item.duration_days is not null then v_now + (v_item.duration_days || ' days')::interval else null end);

  perform public.notify(auth.uid(), 'reward_collected', 'تم شراء عنصر جديد', v_item.label, jsonb_build_object('item_id', p_item_id));

  return jsonb_build_object('success', true, 'price_paid', v_price);
end;
$$;

grant execute on function public.purchase_shop_item(uuid) to authenticated;

-- Equip: allowed if (a) item is free (price_coins = 0) and user meets
-- min_level (the original Phase 4 path, unchanged), or (b) the user
-- owns it via user_inventory (Phase 6 economy path).
create or replace function public.equip_item(p_item_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_item public.cosmetic_items%rowtype;
  v_level integer;
  v_owned boolean;
  v_column text;
begin
  select * into v_item from public.cosmetic_items where id = p_item_id;
  if not found then raise exception 'العنصر غير موجود'; end if;

  select level into v_level from public.profiles where id = auth.uid();
  select exists(select 1 from public.user_inventory where user_id = auth.uid() and item_id = p_item_id
    and (expires_at is null or expires_at > now())) into v_owned;

  if not ((v_item.price_coins = 0 and v_level >= v_item.min_level) or v_owned) then
    raise exception 'لا تملك هذا العنصر';
  end if;

  v_column := case v_item.type
    when 'character' then 'avatar_character'
    when 'frame' then 'current_frame'
    when 'background' then 'current_background'
    when 'title' then 'current_title'
    when 'effect' then 'profile_effect'
    else null
  end;

  if v_column is null then
    raise exception 'لا يمكن تجهيز هذا النوع من العناصر مباشرة';
  end if;

  execute format('update public.profiles set %I = $1 where id = $2', v_column) using v_item.key, auth.uid();
end;
$$;

grant execute on function public.equip_item(uuid) to authenticated;

create or replace function public.admin_grant_item(p_user_id uuid, p_item_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_admin() then raise exception 'للمدير العام فقط'; end if;
  insert into public.user_inventory (user_id, item_id, source) values (p_user_id, p_item_id, 'admin_grant')
  on conflict do nothing;
  perform public.notify(p_user_id, 'reward_collected', 'هدية من الإدارة',
    (select label from public.cosmetic_items where id = p_item_id), '{}'::jsonb);
end;
$$;

create or replace function public.admin_remove_item(p_user_id uuid, p_item_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_admin() then raise exception 'للمدير العام فقط'; end if;
  delete from public.user_inventory where user_id = p_user_id and item_id = p_item_id;
end;
$$;

grant execute on function public.admin_grant_item(uuid, uuid) to authenticated;
grant execute on function public.admin_remove_item(uuid, uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 15: Random Box — weighted roll over configured tiers,
-- grants coins in the rolled value range (see docs note on this
-- deliberate simplification).
-- ------------------------------------------------------------
create or replace function public.open_random_box(p_box_id uuid)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_box public.random_boxes%rowtype;
  v_coins integer;
  v_roll numeric;
  v_cumulative numeric := 0;
  v_tier record;
  v_reward_amount integer;
begin
  select * into v_box from public.random_boxes where id = p_box_id and is_active = true;
  if not found then raise exception 'الصندوق غير متاح'; end if;

  select alpha_coins into v_coins from public.profiles where id = auth.uid();
  if v_coins < v_box.cost_coins then raise exception 'رصيد العملات غير كافٍ'; end if;

  update public.profiles set alpha_coins = alpha_coins - v_box.cost_coins where id = auth.uid();

  v_roll := random() * 100;
  for v_tier in select * from public.random_box_tiers where box_id = p_box_id order by probability_pct desc loop
    v_cumulative := v_cumulative + v_tier.probability_pct;
    if v_roll <= v_cumulative then
      v_reward_amount := v_tier.min_value + floor(random() * (v_tier.max_value - v_tier.min_value + 1));
      update public.profiles set alpha_coins = alpha_coins + v_reward_amount,
        lifetime_coins_earned = lifetime_coins_earned + v_reward_amount
        where id = auth.uid();
      perform public.notify(auth.uid(), 'reward_collected', 'فتحت الصندوق!', v_reward_amount || ' عملة ألفا', '{}'::jsonb);
      return jsonb_build_object('reward_type', 'coins', 'amount', v_reward_amount);
    end if;
  end loop;

  -- Fallback (shouldn't happen if tier probabilities sum to ~100):
  -- refund the box cost rather than silently grant nothing.
  update public.profiles set alpha_coins = alpha_coins + v_box.cost_coins where id = auth.uid();
  return jsonb_build_object('reward_type', 'refund', 'amount', v_box.cost_coins);
end;
$$;

grant execute on function public.open_random_box(uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 16: Collection progress, Alpha Bot messages, prestige style
-- ------------------------------------------------------------
create or replace function public.get_collection_progress()
returns jsonb
language sql
security definer
stable
as $$
  select coalesce(jsonb_object_agg(t.type, jsonb_build_object('collected', t.collected, 'total', t.total)), '{}'::jsonb)
  from (
    select c.type,
           count(*) filter (where c.price_coins = 0 or i.id is not null) as collected,
           count(*) as total
    from public.cosmetic_items c
    left join public.user_inventory i on i.item_id = c.id and i.user_id = auth.uid()
    where c.is_active = true
    group by c.type
  ) t;
$$;

grant execute on function public.get_collection_progress() to authenticated;

create or replace function public.get_bot_message(p_kind bot_message_kind, p_category text default null)
returns text
language sql
security definer
stable
as $$
  select message from public.bot_messages
  where kind = p_kind and is_active = true
    and (p_category is null or category = p_category)
  order by random()
  limit 1;
$$;

grant execute on function public.get_bot_message(bot_message_kind, text) to authenticated;

-- ------------------------------------------------------------
-- SECTION 17: Animal variant switching — server-validated (a raw
-- profiles.update from the client could otherwise set 'golden'/
-- 'crystal' without meeting the unlock condition; the existing
-- profiles_update_own RLS policy only checks role, not this).
-- ------------------------------------------------------------
create or replace function public.set_animal_variant(p_variant text)
returns void
language plpgsql
security definer
as $$
declare
  v_settings public.game_settings%rowtype;
  v_solved integer;
  v_coins integer;
begin
  if p_variant = 'default' then
    update public.profiles set animal_variant = 'default' where id = auth.uid();
    return;
  end if;

  if p_variant not in ('golden', 'crystal') then
    raise exception 'قيمة غير صالحة';
  end if;

  select * into v_settings from public.game_settings where id = true;
  select (total_correct + total_wrong), lifetime_coins_earned into v_solved, v_coins
  from public.profiles where id = auth.uid();

  if v_solved < v_settings.variant_unlock_solved_threshold and v_coins < v_settings.variant_unlock_coins_threshold then
    raise exception 'لم تصل بعد لشرط فتح هذا الشكل (% سؤال محلول أو % عملة)',
      v_settings.variant_unlock_solved_threshold, v_settings.variant_unlock_coins_threshold;
  end if;

  update public.profiles set animal_variant = p_variant where id = auth.uid();
end;
$$;

grant execute on function public.set_animal_variant(text) to authenticated;

-- ------------------------------------------------------------
-- SECTION 18: Seed the full Alpha Animal Collection catalog into
-- cosmetic_items (type='character'). `preview` holds a placeholder
-- emoji only — see the Phase 6 changelog note on real character art
-- being out of scope for a code-only migration. supports_variants=true
-- means the account-wide golden/crystal unlock (set_animal_variant)
-- applies once unlocked, same animal rendered in that finish.
-- ------------------------------------------------------------
insert into public.cosmetic_items (type, key, label, preview, min_level, rarity, price_coins, supports_variants) values
  -- Common
  ('character', 'cat', 'قط', '🐱', 1, 'common', 50, true),
  ('character', 'dog', 'كلب', '🐶', 1, 'common', 50, true),
  ('character', 'fox', 'ثعلب', '🦊', 1, 'common', 50, true),
  ('character', 'rabbit', 'أرنب', '🐰', 1, 'common', 50, true),
  ('character', 'bear', 'دب', '🐻', 1, 'common', 50, true),
  ('character', 'panda', 'باندا', '🐼', 1, 'common', 50, true),
  ('character', 'raccoon', 'راكون', '🦝', 1, 'common', 50, true),
  ('character', 'koala', 'كوالا', '🐨', 1, 'common', 50, true),
  -- Uncommon
  ('character', 'eagle', 'نسر', '🦅', 5, 'uncommon', 150, true),
  ('character', 'lion', 'أسد', '🦁', 5, 'uncommon', 150, true),
  ('character', 'tiger', 'نمر', '🐯', 5, 'uncommon', 150, true),
  ('character', 'owl', 'بومة', '🦉', 5, 'uncommon', 150, true),
  ('character', 'shark', 'قرش', '🦈', 5, 'uncommon', 150, true),
  ('character', 'gray_wolf', 'ذئب رمادي', '🐺', 5, 'uncommon', 150, true),
  ('character', 'crocodile', 'تمساح', '🐊', 5, 'uncommon', 150, true),
  ('character', 'boar', 'خنزير بري', '🐗', 5, 'uncommon', 150, true),
  -- Rare
  ('character', 'gorilla', 'غوريلا', '🦍', 15, 'rare', 400, true),
  ('character', 'bison', 'بيسون', '🐃', 15, 'rare', 400, true),
  ('character', 'deer', 'غزال', '🦌', 15, 'rare', 400, true),
  ('character', 'leopard', 'فهد', '🐆', 15, 'rare', 400, true),
  ('character', 'rhino', 'وحيد القرن', '🦏', 15, 'rare', 400, true),
  ('character', 'elephant', 'فيل', '🐘', 15, 'rare', 400, true),
  ('character', 'phoenix', 'طائر الفينيق', '🐦‍🔥', 15, 'rare', 400, true),
  ('character', 'bat', 'خفاش', '🦇', 15, 'rare', 400, true),
  -- Epic
  ('character', 'ice_wolf', 'ذئب جليدي', '🐺', 30, 'epic', 900, true),
  ('character', 'fire_lion', 'أسد ناري', '🦁', 30, 'epic', 900, true),
  ('character', 'thunder_tiger', 'نمر رعدي', '🐯', 30, 'epic', 900, true),
  ('character', 'shadow_panther', 'فهد الظل', '🐆', 30, 'epic', 900, true),
  ('character', 'ocean_shark', 'قرش المحيط', '🦈', 30, 'epic', 900, true),
  ('character', 'storm_eagle', 'نسر العاصفة', '🦅', 30, 'epic', 900, true),
  ('character', 'lava_bear', 'دب الحمم', '🐻', 30, 'epic', 900, true),
  -- Legendary
  ('character', 'white_lion', 'الأسد الأبيض', '🦁', 50, 'legendary', 2000, true),
  ('character', 'galaxy_wolf', 'ذئب المجرة', '🐺', 50, 'legendary', 2000, true),
  ('character', 'crystal_tiger', 'النمر الكريستالي', '🐯', 50, 'legendary', 2000, true),
  ('character', 'cosmic_eagle', 'النسر الكوني', '🦅', 50, 'legendary', 2000, true),
  ('character', 'sun_phoenix', 'فينيق الشمس', '🐦‍🔥', 50, 'legendary', 2000, true),
  ('character', 'moon_panther', 'فهد القمر', '🐆', 50, 'legendary', 2000, true),
  -- Special (exclusive golden/crystal-only characters — acquired via
  -- random box / achievements / admin grant, not direct shop purchase:
  -- price_coins = 0 here is intentional, they are not equip-by-level-free
  -- either, since price_coins=0 combined with min_level would normally
  -- make Phase 4's free-equip path apply — to prevent that, min_level
  -- is set above the level cap so the only path to owning one is
  -- user_inventory (box/achievement/admin grant).
  ('character', 'golden_wolf', 'الذئب الذهبي', '🐺', 999, 'special', 0, false),
  ('character', 'golden_cat', 'القط الذهبي', '🐱', 999, 'special', 0, false),
  ('character', 'golden_goat', 'الماعز الذهبي', '🐐', 999, 'special', 0, false),
  ('character', 'crystal_wolf', 'الذئب الكريستالي', '🐺', 999, 'special', 0, false),
  ('character', 'crystal_cat', 'القط الكريستالي', '🐱', 999, 'special', 0, false),
  ('character', 'crystal_goat', 'الماعز الكريستالي', '🐐', 999, 'special', 0, false);

-- ------------------------------------------------------------
-- SECTION 19: Seed remaining shop categories (profile effects per the
-- brief's examples, name colors, chat themes, emoji packs, name
-- effects with durations, and a couple of frames/backgrounds beyond
-- Phase 4's minimal defaults).
-- ------------------------------------------------------------
insert into public.cosmetic_items (type, key, label, preview, min_level, rarity, price_coins) values
  ('effect', 'stars', 'نجوم متلألئة', '✨', 10, 'uncommon', 200),
  ('effect', 'fire', 'نار', '🔥', 20, 'rare', 500),
  ('effect', 'lightning', 'برق', '⚡', 35, 'epic', 900),
  ('effect', 'water', 'موج', '🌊', 20, 'rare', 500),
  ('title', 'top_solver', 'محلّل النخبة', null, 25, 'rare', 600),
  ('title', 'streak_master', 'سيد التتابع', null, 20, 'rare', 500),
  ('frame', 'diamond', 'إطار ألماسي', 'diamond', 40, 'epic', 1200),
  ('background', 'galaxy', 'خلفية المجرة', 'galaxy', 30, 'epic', 800),
  ('chat_theme', 'default', 'المظهر الافتراضي', 'default', 1, 'common', 0),
  ('chat_theme', 'midnight', 'منتصف الليل', 'midnight', 15, 'rare', 400),
  ('emoji_pack', 'default', 'الحزمة الافتراضية', 'default', 1, 'common', 0),
  ('emoji_pack', 'alpha_pack', 'حزمة ألفا المميزة', 'alpha', 20, 'rare', 450),
  ('name_effect', 'glow_1d', 'اسم متوهج - يوم واحد', '✨', 5, 'common', 100),
  ('name_effect', 'glow_7d', 'اسم متوهج - 7 أيام', '✨', 10, 'uncommon', 500),
  ('name_effect', 'glow_30d', 'اسم متوهج - 30 يوماً', '✨', 20, 'rare', 1500);

update public.cosmetic_items set duration_days = 1 where key = 'glow_1d';
update public.cosmetic_items set duration_days = 7 where key = 'glow_7d';
update public.cosmetic_items set duration_days = 30 where key = 'glow_30d';
