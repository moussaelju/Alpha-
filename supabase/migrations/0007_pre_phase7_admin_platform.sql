-- ============================================================
-- Alpha.Qudrat — Migration 0007 (Pre-Phase 7: Final Super Admin
-- Management System)
-- Additive only. Run after 0006_phase6_gamification.sql.
--
-- SCOPE NOTE (see docs/08-CHANGELOG.md entry): "Landing Page Sections,
-- Homepage Content, Buttons, Images, Icons, Text" being live
-- right-click-editable is NOT built in this pass — it would require
-- converting existing pages (landing page etc.) from hardcoded JSX
-- into a dynamic CMS-block renderer, which is a rewrite of existing
-- code, explicitly prohibited. Section 8 below lays the data
-- foundation (content_blocks) for that as a future, separately-scoped
-- migration effort, without touching any existing page.
--
-- STABLE IDs: already true platform-wide since Phase 0 — every table
-- uses a uuid primary key (id uuid primary key default
-- uuid_generate_v4()), and all ownership/inventory/unlock references
-- (user_achievements.achievement_id, user_inventory.item_id, etc.)
-- point at that immutable id, never at a mutable key/label/slug. No
-- schema change needed to satisfy this requirement — noted here as
-- confirmation, not as new work.
-- ============================================================

-- ------------------------------------------------------------
-- SECTION 0: platform_themes and ambient_effects (Phase 6) were keyed
-- only by a text `key` — not a stable uuid id like every other table
-- in the schema. That both violates this phase's own "every editable
-- object must have a permanent unique id" requirement and would break
-- the generic version-history trigger below (which expects OLD.id).
-- Fixed here: add a proper uuid id as the real stable identifier;
-- `key` remains as the human-meaningful, renameable slug.
-- ------------------------------------------------------------
alter table public.platform_themes add column id uuid not null default uuid_generate_v4() unique;
alter table public.ambient_effects add column id uuid not null default uuid_generate_v4() unique;

-- ------------------------------------------------------------
-- SECTION 1: Generic admin audit log — every quick-edit/admin mutation
-- writes here via the log_admin_action RPC (called from a Route
-- Handler so IP address can be captured server-side; see
-- src/app/api/admin/log-action/route.ts).
-- ------------------------------------------------------------
create table public.admin_audit_log (
  id uuid primary key default uuid_generate_v4(),
  admin_id uuid not null references public.profiles(id),
  action text not null,              -- 'update' | 'create' | 'delete' | 'archive' | 'restore' | 'duplicate' | ...
  entity_type text not null,         -- 'cosmetic_items' | 'sections' | 'questions' | ...
  entity_id uuid,
  old_value jsonb,
  new_value jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index idx_audit_log_entity on public.admin_audit_log (entity_type, entity_id, created_at desc);
create index idx_audit_log_admin on public.admin_audit_log (admin_id, created_at desc);

alter table public.admin_audit_log enable row level security;
create policy "audit_log_admin_select" on public.admin_audit_log for select using (public.is_admin());
-- Inserts happen exclusively through log_admin_action (security definer
-- below) — no direct client insert policy, so entity_type/action can't
-- be spoofed from outside that one validated path.

create or replace function public.log_admin_action(
  p_action text, p_entity_type text, p_entity_id uuid, p_old_value jsonb, p_new_value jsonb, p_ip_address text default null
)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_admin() then
    raise exception 'للمدير العام فقط';
  end if;
  insert into public.admin_audit_log (admin_id, action, entity_type, entity_id, old_value, new_value, ip_address)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_old_value, p_new_value, p_ip_address);
end;
$$;

grant execute on function public.log_admin_action(text, text, uuid, jsonb, jsonb, text) to authenticated;

-- ------------------------------------------------------------
-- SECTION 2: Generic version history — a reusable trigger function
-- attached to every major admin-editable table, capturing the row's
-- prior state as a jsonb snapshot before each UPDATE.
-- ------------------------------------------------------------
create table public.content_versions (
  id uuid primary key default uuid_generate_v4(),
  entity_type text not null,
  entity_id uuid not null,
  snapshot jsonb not null,
  changed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index idx_content_versions_entity on public.content_versions (entity_type, entity_id, created_at desc);

alter table public.content_versions enable row level security;
create policy "content_versions_admin_select" on public.content_versions for select using (public.is_admin());

create or replace function public.capture_version()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.content_versions (entity_type, entity_id, snapshot, changed_by)
  values (TG_TABLE_NAME, OLD.id, to_jsonb(OLD), auth.uid());
  return NEW;
end;
$$;

-- Attach to every major admin-editable table. Each trigger only fires
-- on UPDATE (the meaningful "what changed" moment) — DELETE isn't
-- versioned here since archive (soft delete) is preferred over hard
-- delete for anything with version history (see Section 3).
create trigger trg_version_cosmetic_items before update on public.cosmetic_items
  for each row execute function public.capture_version();
create trigger trg_version_sections before update on public.sections
  for each row execute function public.capture_version();
create trigger trg_version_questions before update on public.questions
  for each row execute function public.capture_version();
create trigger trg_version_achievements before update on public.achievements
  for each row execute function public.capture_version();
create trigger trg_version_bot_messages before update on public.bot_messages
  for each row execute function public.capture_version();
create trigger trg_version_announcements before update on public.announcements
  for each row execute function public.capture_version();
create trigger trg_version_platform_themes before update on public.platform_themes
  for each row execute function public.capture_version();
create trigger trg_version_random_boxes before update on public.random_boxes
  for each row execute function public.capture_version();

-- Restore: only from an explicit, whitelisted set of (table, column
-- set) pairs — dynamic SQL against an admin-supplied table name would
-- otherwise be a SQL-injection surface. The whitelist mirrors the
-- trigger list above exactly.
create or replace function public.restore_version(p_version_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_version public.content_versions%rowtype;
begin
  if not public.is_admin() then raise exception 'للمدير العام فقط'; end if;

  select * into v_version from public.content_versions where id = p_version_id;
  if not found then raise exception 'الإصدار غير موجود'; end if;

  case v_version.entity_type
    when 'cosmetic_items' then
      update public.cosmetic_items set
        label = v_version.snapshot->>'label', preview = v_version.snapshot->>'preview',
        price_coins = (v_version.snapshot->>'price_coins')::integer,
        min_level = (v_version.snapshot->>'min_level')::integer,
        rarity = (v_version.snapshot->>'rarity')::item_rarity,
        is_active = (v_version.snapshot->>'is_active')::boolean
      where id = v_version.entity_id;
    when 'sections' then
      update public.sections set
        title = v_version.snapshot->>'title', description = v_version.snapshot->>'description',
        icon = v_version.snapshot->>'icon', is_published = (v_version.snapshot->>'is_published')::boolean
      where id = v_version.entity_id;
    when 'questions' then
      update public.questions set
        body = v_version.snapshot->>'body', explanation = v_version.snapshot->>'explanation',
        difficulty = (v_version.snapshot->>'difficulty')::difficulty,
        is_published = (v_version.snapshot->>'is_published')::boolean
      where id = v_version.entity_id;
    when 'achievements' then
      update public.achievements set
        title = v_version.snapshot->>'title', description = v_version.snapshot->>'description',
        xp_reward = (v_version.snapshot->>'xp_reward')::integer, coin_reward = (v_version.snapshot->>'coin_reward')::integer
      where id = v_version.entity_id;
    when 'bot_messages' then
      update public.bot_messages set
        message = v_version.snapshot->>'message', is_active = (v_version.snapshot->>'is_active')::boolean
      where id = v_version.entity_id;
    when 'announcements' then
      update public.announcements set
        title = v_version.snapshot->>'title', body = v_version.snapshot->>'body',
        is_active = (v_version.snapshot->>'is_active')::boolean
      where id = v_version.entity_id;
    when 'platform_themes' then
      update public.platform_themes set
        label = v_version.snapshot->>'label', colors = v_version.snapshot->'colors',
        is_active = (v_version.snapshot->>'is_active')::boolean
      where id = v_version.entity_id;
    when 'random_boxes' then
      update public.random_boxes set
        name = v_version.snapshot->>'name', cost_coins = (v_version.snapshot->>'cost_coins')::integer,
        is_active = (v_version.snapshot->>'is_active')::boolean
      where id = v_version.entity_id;
    else
      raise exception 'استرجاع هذا النوع غير مدعوم: %', v_version.entity_type;
  end case;

  perform public.log_admin_action('restore', v_version.entity_type, v_version.entity_id, null, v_version.snapshot, null);
end;
$$;

grant execute on function public.restore_version(uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 3: Archive support + scheduling windows for the tables the
-- Shop/Event Scheduler sections of this phase's brief target most
-- directly. `archived_at` is deliberately distinct from `is_active`:
-- disable (is_active=false) is a quick, reversible visibility toggle;
-- archive is "move out of the active management list" without
-- deleting history (version rows, inventory, ownership all survive).
-- ------------------------------------------------------------
alter table public.cosmetic_items
  add column archived_at timestamptz,
  add column available_from timestamptz,
  add column available_until timestamptz;

alter table public.sections add column archived_at timestamptz;
alter table public.questions add column archived_at timestamptz;
alter table public.announcements
  add column archived_at timestamptz,
  add column scheduled_at timestamptz,
  add column expires_at timestamptz;

-- ------------------------------------------------------------
-- SECTION 4: Duplicate helpers — server-side so the clone is atomic
-- and consistent (e.g. a duplicated question also clones its choices).
-- ------------------------------------------------------------
create or replace function public.duplicate_cosmetic_item(p_item_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_new_id uuid;
begin
  if not public.is_admin() then raise exception 'للمدير العام فقط'; end if;

  insert into public.cosmetic_items (type, key, label, preview, min_level, is_active, rarity, price_coins,
    sale_price_coins, sale_starts_at, sale_ends_at, is_limited, is_seasonal, supports_variants, duration_days)
  select type, key || '_copy_' || substr(gen_random_uuid()::text, 1, 4), label || ' (نسخة)', preview, min_level,
    false, rarity, price_coins, sale_price_coins, sale_starts_at, sale_ends_at, is_limited, is_seasonal,
    supports_variants, duration_days
  from public.cosmetic_items where id = p_item_id
  returning id into v_new_id;

  perform public.log_admin_action('duplicate', 'cosmetic_items', v_new_id, null,
    (select to_jsonb(c) from public.cosmetic_items c where id = v_new_id), null);

  return v_new_id;
end;
$$;

create or replace function public.duplicate_question(p_question_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_new_id uuid;
begin
  if not public.is_admin() then raise exception 'للمدير العام فقط'; end if;

  insert into public.questions (section_id, body, image_url, explanation, difficulty, tags, order_index, is_published, created_by)
  select section_id, body || ' (نسخة)', image_url, explanation, difficulty, tags, order_index, false, auth.uid()
  from public.questions where id = p_question_id
  returning id into v_new_id;

  insert into public.choices (question_id, body, is_correct, order_index)
  select v_new_id, body, is_correct, order_index from public.choices where question_id = p_question_id;

  perform public.log_admin_action('duplicate', 'questions', v_new_id, null,
    (select to_jsonb(q) from public.questions q where id = v_new_id), null);

  return v_new_id;
end;
$$;

grant execute on function public.duplicate_cosmetic_item(uuid) to authenticated;
grant execute on function public.duplicate_question(uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 5: Bulk actions — set-based, admin-only, each logged as one
-- audit entry summarizing the batch rather than one row per item.
-- ------------------------------------------------------------
create or replace function public.bulk_update_cosmetic_items(
  p_item_ids uuid[], p_is_active boolean default null, p_archived boolean default null,
  p_price_coins integer default null, p_type cosmetic_type default null
)
returns integer
language plpgsql
security definer
as $$
declare
  v_count integer;
begin
  if not public.is_admin() then raise exception 'للمدير العام فقط'; end if;

  update public.cosmetic_items set
    is_active = coalesce(p_is_active, is_active),
    archived_at = case when p_archived is true then now() when p_archived is false then null else archived_at end,
    price_coins = coalesce(p_price_coins, price_coins),
    type = coalesce(p_type, type)
  where id = any(p_item_ids);

  get diagnostics v_count = row_count;

  perform public.log_admin_action('bulk_update', 'cosmetic_items', null, null,
    jsonb_build_object('item_ids', p_item_ids, 'count', v_count), null);

  return v_count;
end;
$$;

grant execute on function public.bulk_update_cosmetic_items(uuid[], boolean, boolean, integer, cosmetic_type) to authenticated;

-- ------------------------------------------------------------
-- SECTION 6: Media Library — upload once, reuse everywhere.
-- ------------------------------------------------------------
create type media_type as enum ('image', 'icon', 'animation');

create table public.media_library (
  id uuid primary key default uuid_generate_v4(),
  url text not null,
  type media_type not null,
  label text not null,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.media_library enable row level security;
create policy "media_library_select" on public.media_library for select using (public.is_admin());
create policy "media_library_admin_write" on public.media_library for insert with check (public.is_admin());
create policy "media_library_admin_delete" on public.media_library for delete using (public.is_admin());

insert into storage.buckets (id, name, public) values ('media-library', 'media-library', true)
on conflict (id) do nothing;

create policy "media_library_bucket_public_read" on storage.objects for select using (bucket_id = 'media-library');
create policy "media_library_bucket_admin_write" on storage.objects for insert with check (bucket_id = 'media-library' and public.is_admin());
create policy "media_library_bucket_admin_delete" on storage.objects for delete using (bucket_id = 'media-library' and public.is_admin());

-- ------------------------------------------------------------
-- SECTION 7: content_blocks — DATA FOUNDATION ONLY for future
-- Landing Page / Homepage live editing. Not consumed by any existing
-- page in this migration (that would require rewriting those pages).
-- Ready for a future, separately-scoped phase to wire in.
-- ------------------------------------------------------------
create table public.content_blocks (
  id uuid primary key default uuid_generate_v4(),
  page text not null,
  section_key text not null,
  content_type text not null default 'text' check (content_type in ('text', 'image', 'icon', 'url')),
  value text not null,
  order_index integer not null default 0,
  is_active boolean not null default true,
  unique (page, section_key)
);

alter table public.content_blocks enable row level security;
create policy "content_blocks_select" on public.content_blocks for select using (is_active = true or public.is_admin());
create policy "content_blocks_admin_all" on public.content_blocks for all using (public.is_admin()) with check (public.is_admin());

create trigger trg_version_content_blocks before update on public.content_blocks
  for each row execute function public.capture_version();
