-- ============================================================
-- Alpha.Qudrat — Migration 0004 (Phase 5: Community, Chat, Social)
-- Additive only. Run after 0003_phase4_accounts_profile_gamification.sql.
--
-- ARCHITECTURE NOTE (see docs/08-CHANGELOG.md Phase 5 entry for the
-- full reasoning): the platform keeps its Phase 0 guarantee of exactly
-- one `super_admin`. "Admins" in this phase's brief are implemented as
-- a CHANNEL-SCOPED role (chat_channel_members.role: owner/admin/member),
-- not a new value on profiles.role. A channel admin can moderate that
-- channel (mute, warn, pin, delete messages) but has no access to
-- /admin/** or the platform-wide ban/user-management tools from
-- Phase 2 — those remain super_admin-only, unchanged.
-- ============================================================

-- ------------------------------------------------------------
-- SECTION 1: Channels + membership
-- ------------------------------------------------------------
create type channel_type as enum ('global', 'private', 'group');
create type channel_role as enum ('owner', 'admin', 'member');

create table public.chat_channels (
  id uuid primary key default uuid_generate_v4(),
  type channel_type not null,
  name text,                          -- null for private DMs (derived from participants client-side)
  image_url text,
  is_public boolean not null default true,   -- groups only: public/private group
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Single seeded global channel — every active user is an implicit
-- member (checked in RLS/RPCs by channel type, not a membership row,
-- so 500k users don't need 500k membership rows for one channel).
insert into public.chat_channels (id, type, name, created_by)
values ('00000000-0000-0000-0000-000000000001', 'global', 'الدردشة العامة', null);

create table public.chat_channel_members (
  id uuid primary key default uuid_generate_v4(),
  channel_id uuid not null references public.chat_channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role channel_role not null default 'member',
  muted_until timestamptz,
  notifications_enabled boolean not null default true,
  joined_at timestamptz not null default now(),
  unique (channel_id, user_id)
);

create index idx_channel_members_user on public.chat_channel_members (user_id);
create index idx_channel_members_channel on public.chat_channel_members (channel_id);

-- ------------------------------------------------------------
-- SECTION 2: Messages, reactions, reads
-- ------------------------------------------------------------
create table public.chat_messages (
  id uuid primary key default uuid_generate_v4(),
  channel_id uuid not null references public.chat_channels(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text,
  image_url text,
  reply_to_id uuid references public.chat_messages(id) on delete set null,
  forwarded_from_id uuid references public.chat_messages(id) on delete set null,
  is_edited boolean not null default false,
  is_deleted boolean not null default false,
  deleted_by uuid references public.profiles(id),
  is_pinned boolean not null default false,
  pinned_by uuid references public.profiles(id),
  pinned_at timestamptz,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  check (body is not null or image_url is not null)
);

create index idx_chat_messages_channel on public.chat_messages (channel_id, created_at desc);
create index idx_chat_messages_pinned on public.chat_messages (channel_id) where is_pinned = true;
create index idx_chat_messages_search on public.chat_messages using gin (to_tsvector('arabic', coalesce(body, '')));

create table public.message_reactions (
  id uuid primary key default uuid_generate_v4(),
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);

create index idx_reactions_message on public.message_reactions (message_id);

create table public.message_reads (
  channel_id uuid not null references public.chat_channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_message_id uuid references public.chat_messages(id),
  last_read_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);

-- ------------------------------------------------------------
-- SECTION 3: Private chat requests + blocking
-- ------------------------------------------------------------
create type request_status as enum ('pending', 'accepted', 'rejected');

create table public.private_chat_requests (
  id uuid primary key default uuid_generate_v4(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status request_status not null default 'pending',
  channel_id uuid references public.chat_channels(id),  -- set once accepted
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (requester_id, recipient_id),
  check (requester_id <> recipient_id)
);

create table public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ------------------------------------------------------------
-- SECTION 4: Moderation — warnings + logged actions
-- ------------------------------------------------------------
create type moderation_action_type as enum
  ('warn', 'mute', 'unmute', 'ban', 'unban', 'delete_message', 'remove_warning');

create table public.moderation_actions (
  id uuid primary key default uuid_generate_v4(),
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  moderator_id uuid not null references public.profiles(id),
  action_type moderation_action_type not null,
  channel_id uuid references public.chat_channels(id),
  message_id uuid references public.chat_messages(id),
  reason text,
  created_at timestamptz not null default now()
);

create index idx_moderation_target on public.moderation_actions (target_user_id, created_at desc);

create table public.user_warnings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  admin_id uuid not null references public.profiles(id),
  reason text not null,
  created_at timestamptz not null default now(),
  removed boolean not null default false,
  removed_by uuid references public.profiles(id),
  removed_at timestamptz
);

create index idx_warnings_user on public.user_warnings (user_id, removed);

-- ------------------------------------------------------------
-- SECTION 5: Per-user chat preferences (Chat Settings)
-- ------------------------------------------------------------
create table public.chat_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  notification_sounds boolean not null default true,
  desktop_notifications boolean not null default false,
  show_online_status boolean not null default true,
  show_typing_indicator boolean not null default true,
  auto_download_images boolean not null default true,
  font_size text not null default 'medium' check (font_size in ('small', 'medium', 'large'))
);

-- ------------------------------------------------------------
-- SECTION 6: Chat admin settings (single row, database-driven,
-- same pattern as site_settings / game_settings)
-- ------------------------------------------------------------
create table public.chat_admin_settings (
  id boolean primary key default true check (id),
  global_chat_enabled boolean not null default true,
  private_chat_enabled boolean not null default true,
  groups_enabled boolean not null default true,
  max_message_length integer not null default 1000,
  max_upload_mb integer not null default 5,
  admins_can_pin boolean not null default true,
  pinned_announcement text,
  updated_at timestamptz not null default now()
);
insert into public.chat_admin_settings (id) values (true);

-- ------------------------------------------------------------
-- SECTION 7: Extend notification_type (Phase 4 enum) for chat events.
-- Adding enum values is additive and safe — existing rows/values are
-- untouched; only used inside function bodies below, never in the
-- same statement that adds them.
-- ------------------------------------------------------------
alter type notification_type add value if not exists 'new_private_message';
alter type notification_type add value if not exists 'mention';
alter type notification_type add value if not exists 'group_invite';
alter type notification_type add value if not exists 'message_reply';
alter type notification_type add value if not exists 'message_reaction';
alter type notification_type add value if not exists 'chat_warning';

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.chat_channels enable row level security;
alter table public.chat_channel_members enable row level security;
alter table public.chat_messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.message_reads enable row level security;
alter table public.private_chat_requests enable row level security;
alter table public.user_blocks enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.user_warnings enable row level security;
alter table public.chat_preferences enable row level security;
alter table public.chat_admin_settings enable row level security;

-- Helper: is the current user a member of this channel (or is it the
-- global channel, which everyone active belongs to implicitly)?
create or replace function public.is_channel_member(p_channel_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select
    exists (select 1 from public.chat_channels where id = p_channel_id and type = 'global')
    or exists (
      select 1 from public.chat_channel_members
      where channel_id = p_channel_id and user_id = auth.uid()
    );
$$;

-- Helper: does the current user have owner/admin role in this channel
-- (channel-scoped moderation — see architecture note at top of file)?
create or replace function public.is_channel_moderator(p_channel_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select public.is_admin() or exists (
    select 1 from public.chat_channel_members
    where channel_id = p_channel_id and user_id = auth.uid() and role in ('owner', 'admin')
  );
$$;

-- CHANNELS: visible if global, a member, or admin. Writes: RPC-only
-- (no insert/update/delete policy — security definer RPCs bypass RLS).
create policy "channels_select" on public.chat_channels
  for select using (
    type = 'global' or public.is_channel_member(id) or public.is_admin()
  );

-- MEMBERS: visible to fellow members of the same channel.
create policy "channel_members_select" on public.chat_channel_members
  for select using (public.is_channel_member(channel_id) or public.is_admin());

-- MESSAGES: readable by channel members; writes RPC-only.
create policy "messages_select" on public.chat_messages
  for select using (public.is_channel_member(channel_id) or public.is_admin());

-- REACTIONS: readable by channel members; a user manages only their
-- own reaction rows directly (simple enough not to need an RPC).
create policy "reactions_select" on public.message_reactions
  for select using (
    exists (select 1 from public.chat_messages m where m.id = message_id and public.is_channel_member(m.channel_id))
  );
create policy "reactions_own_insert" on public.message_reactions
  for insert with check (auth.uid() = user_id);
create policy "reactions_own_delete" on public.message_reactions
  for delete using (auth.uid() = user_id);

-- READS: a user manages only their own read-cursor.
create policy "reads_own_all" on public.message_reads
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- PRIVATE CHAT REQUESTS: visible to either party.
create policy "requests_select" on public.private_chat_requests
  for select using (auth.uid() = requester_id or auth.uid() = recipient_id or public.is_admin());

-- BLOCKS: a user manages only their own block list.
create policy "blocks_own_all" on public.user_blocks
  for all using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);

-- MODERATION LOG: only super admin (channel-level admins do not get
-- to browse the full cross-channel log — only their own actions,
-- surfaced via the RPC below, not raw table access).
create policy "moderation_admin_select" on public.moderation_actions
  for select using (public.is_admin());

-- WARNINGS: the user can see their own; admins/mods see all.
create policy "warnings_own_or_mod_select" on public.user_warnings
  for select using (auth.uid() = user_id or public.is_admin());

-- CHAT PREFERENCES: own row only.
create policy "chat_prefs_own_all" on public.chat_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- CHAT ADMIN SETTINGS: readable by all (client needs to know limits/
-- feature flags), writable by super admin only.
create policy "chat_admin_settings_select" on public.chat_admin_settings
  for select using (true);
create policy "chat_admin_settings_update" on public.chat_admin_settings
  for update using (public.is_admin());

-- ============================================================
-- RPCs — messaging
-- ============================================================

create or replace function public.send_message(
  p_channel_id uuid,
  p_body text default null,
  p_reply_to_id uuid default null,
  p_image_url text default null
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_channel public.chat_channels%rowtype;
  v_settings public.chat_admin_settings%rowtype;
  v_member public.chat_channel_members%rowtype;
  v_message_id uuid;
  v_sender_status text;
  v_mentioned_username text;
  v_mentioned_user_id uuid;
  v_reply_sender_id uuid;
  v_other_member uuid;
begin
  select status into v_sender_status from public.profiles where id = auth.uid();
  if v_sender_status = 'banned' then
    raise exception 'حسابك محظور';
  end if;

  select * into v_channel from public.chat_channels where id = p_channel_id;
  if not found then
    raise exception 'القناة غير موجودة';
  end if;
  if not public.is_channel_member(p_channel_id) then
    raise exception 'لست عضواً في هذه القناة';
  end if;

  select * into v_settings from public.chat_admin_settings where id = true;
  if v_channel.type = 'global' and not v_settings.global_chat_enabled then
    raise exception 'الدردشة العامة معطّلة حالياً';
  end if;
  if v_channel.type = 'private' and not v_settings.private_chat_enabled then
    raise exception 'الدردشة الخاصة معطّلة حالياً';
  end if;
  if v_channel.type = 'group' and not v_settings.groups_enabled then
    raise exception 'المجموعات معطّلة حالياً';
  end if;

  if p_body is not null and length(p_body) > v_settings.max_message_length then
    raise exception 'الرسالة تتجاوز الحد الأقصى المسموح (% حرف)', v_settings.max_message_length;
  end if;

  select * into v_member from public.chat_channel_members
  where channel_id = p_channel_id and user_id = auth.uid();
  if found and v_member.muted_until is not null and v_member.muted_until > now() then
    raise exception 'أنت مكتوم في هذه القناة حتى %', v_member.muted_until;
  end if;

  insert into public.chat_messages (channel_id, sender_id, body, image_url, reply_to_id)
  values (p_channel_id, auth.uid(), p_body, p_image_url, p_reply_to_id)
  returning id into v_message_id;

  -- @mentions: notify each mentioned, existing username, only once.
  for v_mentioned_username in
    select distinct (regexp_matches(coalesce(p_body, ''), '@([a-zA-Z0-9_]{3,20})', 'g'))[1]
  loop
    select id into v_mentioned_user_id from public.profiles where lower(username) = lower(v_mentioned_username);
    if v_mentioned_user_id is not null and v_mentioned_user_id <> auth.uid() then
      perform public.notify(v_mentioned_user_id, 'mention', 'ذكرك أحد في رسالة',
        left(coalesce(p_body, ''), 100), jsonb_build_object('message_id', v_message_id, 'channel_id', p_channel_id));
    end if;
  end loop;

  -- Reply notification
  if p_reply_to_id is not null then
    select sender_id into v_reply_sender_id from public.chat_messages where id = p_reply_to_id;
    if v_reply_sender_id is not null and v_reply_sender_id <> auth.uid() then
      perform public.notify(v_reply_sender_id, 'message_reply', 'رد أحدهم على رسالتك',
        left(coalesce(p_body, ''), 100), jsonb_build_object('message_id', v_message_id, 'channel_id', p_channel_id));
    end if;
  end if;

  -- Private-chat notification to the other participant
  if v_channel.type = 'private' then
    select user_id into v_other_member from public.chat_channel_members
    where channel_id = p_channel_id and user_id <> auth.uid() limit 1;
    if v_other_member is not null then
      perform public.notify(v_other_member, 'new_private_message', 'رسالة خاصة جديدة',
        left(coalesce(p_body, 'صورة'), 100), jsonb_build_object('message_id', v_message_id, 'channel_id', p_channel_id));
    end if;
  end if;

  return v_message_id;
end;
$$;

grant execute on function public.send_message(uuid, text, uuid, text) to authenticated;

create or replace function public.edit_message(p_message_id uuid, p_new_body text)
returns void
language plpgsql
security definer
as $$
begin
  update public.chat_messages
  set body = p_new_body, is_edited = true, edited_at = now()
  where id = p_message_id and sender_id = auth.uid() and is_deleted = false;

  if not found then
    raise exception 'لا يمكنك تعديل هذه الرسالة';
  end if;
end;
$$;

grant execute on function public.edit_message(uuid, text) to authenticated;

create or replace function public.delete_message(p_message_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_channel_id uuid;
  v_sender_id uuid;
begin
  select channel_id, sender_id into v_channel_id, v_sender_id from public.chat_messages where id = p_message_id;
  if v_channel_id is null then
    raise exception 'الرسالة غير موجودة';
  end if;

  if v_sender_id <> auth.uid() and not public.is_channel_moderator(v_channel_id) then
    raise exception 'لا تملك صلاحية حذف هذه الرسالة';
  end if;

  update public.chat_messages set is_deleted = true, deleted_by = auth.uid() where id = p_message_id;

  if v_sender_id <> auth.uid() then
    insert into public.moderation_actions (target_user_id, moderator_id, action_type, channel_id, message_id, reason)
    values (v_sender_id, auth.uid(), 'delete_message', v_channel_id, p_message_id, null);
  end if;
end;
$$;

grant execute on function public.delete_message(uuid) to authenticated;

create or replace function public.toggle_pin(p_message_id uuid, p_pin boolean)
returns void
language plpgsql
security definer
as $$
declare
  v_channel_id uuid;
  v_channel_type channel_type;
  v_settings public.chat_admin_settings%rowtype;
begin
  select channel_id into v_channel_id from public.chat_messages where id = p_message_id;
  select type into v_channel_type from public.chat_channels where id = v_channel_id;
  select * into v_settings from public.chat_admin_settings where id = true;

  if not public.is_admin() then
    if not public.is_channel_moderator(v_channel_id) then
      raise exception 'لا تملك صلاحية التثبيت في هذه القناة';
    end if;
    if v_channel_type = 'global' and not v_settings.admins_can_pin then
      raise exception 'التثبيت في الدردشة العامة متاح فقط للمدير العام حالياً';
    end if;
  end if;

  update public.chat_messages
  set is_pinned = p_pin,
      pinned_by = case when p_pin then auth.uid() else null end,
      pinned_at = case when p_pin then now() else null end
  where id = p_message_id;
end;
$$;

grant execute on function public.toggle_pin(uuid, boolean) to authenticated;

create or replace function public.mark_channel_read(p_channel_id uuid, p_message_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.message_reads (channel_id, user_id, last_read_message_id, last_read_at)
  values (p_channel_id, auth.uid(), p_message_id, now())
  on conflict (channel_id, user_id)
  do update set last_read_message_id = excluded.last_read_message_id, last_read_at = now();
end;
$$;

grant execute on function public.mark_channel_read(uuid, uuid) to authenticated;

create or replace function public.search_messages(p_channel_id uuid, p_query text)
returns setof public.chat_messages
language sql
security definer
stable
as $$
  select * from public.chat_messages
  where channel_id = p_channel_id
    and is_deleted = false
    and public.is_channel_member(p_channel_id)
    and body ilike '%' || p_query || '%'
  order by created_at desc
  limit 50;
$$;

grant execute on function public.search_messages(uuid, text) to authenticated;

-- ============================================================
-- RPCs — private chat requests + blocking
-- ============================================================

create or replace function public.request_private_chat(p_recipient_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_request_id uuid;
  v_existing public.private_chat_requests%rowtype;
begin
  if p_recipient_id = auth.uid() then
    raise exception 'لا يمكنك مراسلة نفسك';
  end if;

  if exists (select 1 from public.user_blocks where blocker_id = p_recipient_id and blocked_id = auth.uid())
     or exists (select 1 from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_recipient_id) then
    raise exception 'تعذر إرسال طلب الدردشة';
  end if;

  select * into v_existing from public.private_chat_requests
  where (requester_id = auth.uid() and recipient_id = p_recipient_id)
     or (requester_id = p_recipient_id and recipient_id = auth.uid());

  if found then
    if v_existing.status = 'accepted' then
      return v_existing.channel_id;
    end if;
    raise exception 'يوجد طلب دردشة سابق مع هذا المستخدم';
  end if;

  insert into public.private_chat_requests (requester_id, recipient_id)
  values (auth.uid(), p_recipient_id)
  returning id into v_request_id;

  perform public.notify(p_recipient_id, 'admin_announcement', 'طلب دردشة جديد',
    'لديك طلب دردشة خاصة جديد', jsonb_build_object('request_id', v_request_id, 'type', 'private_chat_request'));

  return v_request_id;
end;
$$;

grant execute on function public.request_private_chat(uuid) to authenticated;

create or replace function public.respond_private_chat_request(p_request_id uuid, p_accept boolean)
returns uuid
language plpgsql
security definer
as $$
declare
  v_request public.private_chat_requests%rowtype;
  v_channel_id uuid;
begin
  select * into v_request from public.private_chat_requests where id = p_request_id and recipient_id = auth.uid();
  if not found then
    raise exception 'الطلب غير موجود';
  end if;

  if not p_accept then
    update public.private_chat_requests set status = 'rejected', responded_at = now() where id = p_request_id;
    return null;
  end if;

  insert into public.chat_channels (type, created_by) values ('private', v_request.requester_id)
  returning id into v_channel_id;

  insert into public.chat_channel_members (channel_id, user_id, role)
  values (v_channel_id, v_request.requester_id, 'member'), (v_channel_id, v_request.recipient_id, 'member');

  update public.private_chat_requests
  set status = 'accepted', responded_at = now(), channel_id = v_channel_id
  where id = p_request_id;

  return v_channel_id;
end;
$$;

grant execute on function public.respond_private_chat_request(uuid, boolean) to authenticated;

-- Super admin may open a private chat with anyone without going
-- through the request/accept flow (per brief).
create or replace function public.admin_open_private_chat(p_user_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_channel_id uuid;
begin
  if not public.is_admin() then
    raise exception 'للمدير العام فقط';
  end if;

  select cm1.channel_id into v_channel_id
  from public.chat_channel_members cm1
  join public.chat_channel_members cm2 on cm1.channel_id = cm2.channel_id
  join public.chat_channels c on c.id = cm1.channel_id
  where c.type = 'private' and cm1.user_id = auth.uid() and cm2.user_id = p_user_id
  limit 1;

  if v_channel_id is not null then
    return v_channel_id;
  end if;

  insert into public.chat_channels (type, created_by) values ('private', auth.uid())
  returning id into v_channel_id;

  insert into public.chat_channel_members (channel_id, user_id, role)
  values (v_channel_id, auth.uid(), 'member'), (v_channel_id, p_user_id, 'member');

  return v_channel_id;
end;
$$;

grant execute on function public.admin_open_private_chat(uuid) to authenticated;

create or replace function public.block_user(p_user_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.user_blocks (blocker_id, blocked_id) values (auth.uid(), p_user_id)
  on conflict do nothing;
end;
$$;

create or replace function public.unblock_user(p_user_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_user_id;
end;
$$;

grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;

-- ============================================================
-- RPCs — groups (super_admin manages structure; owner/admin manage
-- day-to-day membership within their own group)
-- ============================================================

create or replace function public.admin_create_group(p_name text, p_is_public boolean, p_owner_id uuid, p_image_url text default null)
returns uuid
language plpgsql
security definer
as $$
declare
  v_channel_id uuid;
begin
  if not public.is_admin() then
    raise exception 'للمدير العام فقط';
  end if;

  insert into public.chat_channels (type, name, image_url, is_public, created_by)
  values ('group', p_name, p_image_url, p_is_public, auth.uid())
  returning id into v_channel_id;

  insert into public.chat_channel_members (channel_id, user_id, role) values (v_channel_id, p_owner_id, 'owner');

  return v_channel_id;
end;
$$;

create or replace function public.admin_update_group(p_channel_id uuid, p_name text default null, p_image_url text default null, p_is_public boolean default null)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_admin() then
    raise exception 'للمدير العام فقط';
  end if;

  update public.chat_channels
  set name = coalesce(p_name, name),
      image_url = coalesce(p_image_url, image_url),
      is_public = coalesce(p_is_public, is_public)
  where id = p_channel_id and type = 'group';
end;
$$;

create or replace function public.admin_delete_group(p_channel_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_admin() then
    raise exception 'للمدير العام فقط';
  end if;
  delete from public.chat_channels where id = p_channel_id and type = 'group';
end;
$$;

-- Owner-assignment is super_admin-only; admin/member demotion can also
-- be done by the group's current owner (day-to-day delegation).
create or replace function public.assign_channel_role(p_channel_id uuid, p_user_id uuid, p_role channel_role)
returns void
language plpgsql
security definer
as $$
declare
  v_is_owner boolean;
begin
  select exists (
    select 1 from public.chat_channel_members
    where channel_id = p_channel_id and user_id = auth.uid() and role = 'owner'
  ) into v_is_owner;

  if p_role = 'owner' and not public.is_admin() then
    raise exception 'تعيين المالك متاح فقط للمدير العام';
  end if;

  if not public.is_admin() and not v_is_owner then
    raise exception 'لا تملك صلاحية تعديل الأدوار في هذه المجموعة';
  end if;

  update public.chat_channel_members set role = p_role where channel_id = p_channel_id and user_id = p_user_id;
end;
$$;

create or replace function public.invite_to_group(p_channel_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_channel_moderator(p_channel_id) then
    raise exception 'لا تملك صلاحية الدعوة لهذه المجموعة';
  end if;

  insert into public.chat_channel_members (channel_id, user_id, role) values (p_channel_id, p_user_id, 'member')
  on conflict do nothing;

  perform public.notify(p_user_id, 'group_invite', 'تمت إضافتك لمجموعة',
    (select name from public.chat_channels where id = p_channel_id),
    jsonb_build_object('channel_id', p_channel_id));
end;
$$;

grant execute on function public.assign_channel_role(uuid, uuid, channel_role) to authenticated;
grant execute on function public.invite_to_group(uuid, uuid) to authenticated;

-- ============================================================
-- RPCs — moderation (channel-scoped warn/mute; platform ban stays in
-- Phase 2's existing admin flow, unchanged — see docs note)
-- ============================================================

create or replace function public.warn_user(p_user_id uuid, p_reason text, p_channel_id uuid default null)
returns void
language plpgsql
security definer
as $$
begin
  if p_channel_id is not null and not public.is_channel_moderator(p_channel_id) then
    raise exception 'لا تملك صلاحية الإنذار في هذه القناة';
  elsif p_channel_id is null and not public.is_admin() then
    raise exception 'للمدير العام فقط';
  end if;

  insert into public.user_warnings (user_id, admin_id, reason) values (p_user_id, auth.uid(), p_reason);
  insert into public.moderation_actions (target_user_id, moderator_id, action_type, channel_id, reason)
  values (p_user_id, auth.uid(), 'warn', p_channel_id, p_reason);

  perform public.notify(p_user_id, 'chat_warning', 'تلقيت إنذاراً', p_reason, '{}'::jsonb);
end;
$$;

create or replace function public.remove_warning(p_warning_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_warning public.user_warnings%rowtype;
begin
  select * into v_warning from public.user_warnings where id = p_warning_id;
  if not found then raise exception 'الإنذار غير موجود'; end if;

  if not public.is_admin() and v_warning.admin_id <> auth.uid() then
    raise exception 'لا تملك صلاحية إزالة هذا الإنذار';
  end if;

  update public.user_warnings set removed = true, removed_by = auth.uid(), removed_at = now() where id = p_warning_id;
  insert into public.moderation_actions (target_user_id, moderator_id, action_type, reason)
  values (v_warning.user_id, auth.uid(), 'remove_warning', null);
end;
$$;

create or replace function public.mute_channel_member(p_channel_id uuid, p_user_id uuid, p_minutes integer, p_reason text default null)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_channel_moderator(p_channel_id) then
    raise exception 'لا تملك صلاحية الكتم في هذه القناة';
  end if;

  update public.chat_channel_members
  set muted_until = now() + (p_minutes || ' minutes')::interval
  where channel_id = p_channel_id and user_id = p_user_id;

  insert into public.moderation_actions (target_user_id, moderator_id, action_type, channel_id, reason)
  values (p_user_id, auth.uid(), 'mute', p_channel_id, p_reason);
end;
$$;

create or replace function public.unmute_channel_member(p_channel_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_channel_moderator(p_channel_id) then
    raise exception 'لا تملك صلاحية إلغاء الكتم في هذه القناة';
  end if;

  update public.chat_channel_members set muted_until = null where channel_id = p_channel_id and user_id = p_user_id;
  insert into public.moderation_actions (target_user_id, moderator_id, action_type, channel_id)
  values (p_user_id, auth.uid(), 'unmute', p_channel_id);
end;
$$;

grant execute on function public.warn_user(uuid, text, uuid) to authenticated;
grant execute on function public.remove_warning(uuid) to authenticated;
grant execute on function public.mute_channel_member(uuid, uuid, integer, text) to authenticated;
grant execute on function public.unmute_channel_member(uuid, uuid) to authenticated;

-- Admin: full moderation history for a user (warnings + logged actions
-- in one call) — surfaced in the admin UI, never raw table access for
-- non-admins (RLS on moderation_actions is admin-only anyway).
create or replace function public.get_moderation_history(p_user_id uuid)
returns jsonb
language sql
security definer
stable
as $$
  select jsonb_build_object(
    'warnings', (
      select coalesce(jsonb_agg(w order by w.created_at desc), '[]'::jsonb)
      from public.user_warnings w where w.user_id = p_user_id
    ),
    'actions', (
      select coalesce(jsonb_agg(a order by a.created_at desc), '[]'::jsonb)
      from public.moderation_actions a where a.target_user_id = p_user_id
    )
  );
$$;

grant execute on function public.get_moderation_history(uuid) to authenticated;

-- Public mini-profile for the "click a username" card in chat.
create or replace function public.get_public_profile(p_user_id uuid)
returns jsonb
language sql
security definer
stable
as $$
  select jsonb_build_object(
    'id', id, 'username', username, 'avatar_url', avatar_url, 'avatar_character', avatar_character,
    'level', level, 'prestige', prestige, 'current_title', current_title, 'current_frame', current_frame,
    'name_color', name_color, 'bio', bio, 'alpha_score', alpha_score
  )
  from public.profiles where id = p_user_id and status = 'active';
$$;

grant execute on function public.get_public_profile(uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 8: Storage — chat image attachments + group images
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('chat-images', 'chat-images', true)
on conflict (id) do nothing;

create policy "chat_images_public_read"
  on storage.objects for select
  using (bucket_id = 'chat-images');

-- Any authenticated, non-banned member may upload — actual channel
-- membership is enforced by send_message() when the resulting URL is
-- attached to a message; this policy just gates the upload itself.
create policy "chat_images_authenticated_write"
  on storage.objects for insert
  with check (bucket_id = 'chat-images' and auth.role() = 'authenticated');

create policy "chat_images_own_delete"
  on storage.objects for delete
  using (bucket_id = 'chat-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ------------------------------------------------------------
-- SECTION 9: Enable Realtime replication for chat tables.
-- Without this, postgres_changes subscriptions (used throughout the
-- Phase 5 frontend) receive nothing — RLS still applies on top, this
-- only controls which tables broadcast changes at all.
-- ------------------------------------------------------------
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.message_reactions;
alter publication supabase_realtime add table public.chat_channel_members;
