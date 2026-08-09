-- ============================================================
-- Alpha.Qudrat — Migration 0005 (Phase 5 Final Polish)
-- Additive only. Run after 0004_phase5_chat_social.sql.
-- ============================================================

-- ------------------------------------------------------------
-- SECTION 1: send_message — redefined (same core signature, one new
-- optional trailing param) to support true forwarding. Old 3-arg call
-- sites (from the initial Phase 5 UI) still work unchanged.
-- ------------------------------------------------------------
create or replace function public.send_message(
  p_channel_id uuid,
  p_body text default null,
  p_reply_to_id uuid default null,
  p_image_url text default null,
  p_forwarded_from_id uuid default null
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

  insert into public.chat_messages (channel_id, sender_id, body, image_url, reply_to_id, forwarded_from_id)
  values (p_channel_id, auth.uid(), p_body, p_image_url, p_reply_to_id, p_forwarded_from_id)
  returning id into v_message_id;

  for v_mentioned_username in
    select distinct (regexp_matches(coalesce(p_body, ''), '@([a-zA-Z0-9_]{3,20})', 'g'))[1]
  loop
    select id into v_mentioned_user_id from public.profiles where lower(username) = lower(v_mentioned_username);
    if v_mentioned_user_id is not null and v_mentioned_user_id <> auth.uid() then
      perform public.notify(v_mentioned_user_id, 'mention', 'ذكرك أحد في رسالة',
        left(coalesce(p_body, ''), 100), jsonb_build_object('message_id', v_message_id, 'channel_id', p_channel_id));
    end if;
  end loop;

  if p_reply_to_id is not null then
    select sender_id into v_reply_sender_id from public.chat_messages where id = p_reply_to_id;
    if v_reply_sender_id is not null and v_reply_sender_id <> auth.uid() then
      perform public.notify(v_reply_sender_id, 'message_reply', 'رد أحدهم على رسالتك',
        left(coalesce(p_body, ''), 100), jsonb_build_object('message_id', v_message_id, 'channel_id', p_channel_id));
    end if;
  end if;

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

grant execute on function public.send_message(uuid, text, uuid, text, uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 2: Public group self-service join (browse/search/join page)
-- ------------------------------------------------------------
create or replace function public.join_public_group(p_channel_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_channel public.chat_channels%rowtype;
begin
  select * into v_channel from public.chat_channels where id = p_channel_id and type = 'group';
  if not found then
    raise exception 'المجموعة غير موجودة';
  end if;
  if not v_channel.is_public then
    raise exception 'هذه مجموعة خاصة، تحتاج دعوة للانضمام';
  end if;

  insert into public.chat_channel_members (channel_id, user_id, role)
  values (p_channel_id, auth.uid(), 'member')
  on conflict do nothing;
end;
$$;

create or replace function public.leave_group(p_channel_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  delete from public.chat_channel_members
  where channel_id = p_channel_id and user_id = auth.uid()
    and role <> 'owner'; -- owners must transfer ownership first (assign_channel_role, super_admin-gated)
end;
$$;

grant execute on function public.join_public_group(uuid) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;

-- Public groups directory needs to be browsable/searchable by anyone,
-- including non-members — narrower than the existing membership-gated
-- SELECT policy on chat_channels, so this is a dedicated curated RPC
-- rather than a broadened table policy.
create or replace function public.browse_public_groups(p_query text default '')
returns table (id uuid, name text, image_url text, member_count bigint, created_at timestamptz)
language sql
security definer
stable
as $$
  select c.id, c.name, c.image_url, count(m.id) as member_count, c.created_at
  from public.chat_channels c
  left join public.chat_channel_members m on m.channel_id = c.id
  where c.type = 'group' and c.is_public = true
    and (p_query = '' or c.name ilike '%' || p_query || '%')
  group by c.id
  order by member_count desc
  limit 50;
$$;

grant execute on function public.browse_public_groups(text) to authenticated;

-- Members of a channel, joined with public profile fields — used by
-- the group member management page (distinct from the raw
-- chat_channel_members RLS-select, which doesn't include profile data).
create or replace function public.get_channel_members(p_channel_id uuid)
returns table (user_id uuid, username text, avatar_url text, level integer, role channel_role, muted_until timestamptz, joined_at timestamptz)
language sql
security definer
stable
as $$
  select m.user_id, p.username, p.avatar_url, p.level, m.role, m.muted_until, m.joined_at
  from public.chat_channel_members m
  join public.profiles p on p.id = m.user_id
  where m.channel_id = p_channel_id and public.is_channel_member(p_channel_id)
  order by m.role, p.username;
$$;

grant execute on function public.get_channel_members(uuid) to authenticated;

create or replace function public.remove_channel_member(p_channel_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_channel_moderator(p_channel_id) then
    raise exception 'لا تملك صلاحية إزالة الأعضاء';
  end if;
  delete from public.chat_channel_members
  where channel_id = p_channel_id and user_id = p_user_id and role <> 'owner';
end;
$$;

grant execute on function public.remove_channel_member(uuid, uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 3: search_messages — redefined with a content filter
-- ('all' | 'images' | 'links' | 'mentions'), same base signature via
-- a new optional trailing param.
-- ------------------------------------------------------------
create or replace function public.search_messages(p_channel_id uuid, p_query text, p_filter text default 'all')
returns setof public.chat_messages
language sql
security definer
stable
as $$
  select * from public.chat_messages
  where channel_id = p_channel_id
    and is_deleted = false
    and public.is_channel_member(p_channel_id)
    and (p_query = '' or body ilike '%' || p_query || '%')
    and (
      p_filter = 'all'
      or (p_filter = 'images' and image_url is not null)
      or (p_filter = 'links' and body ~* 'https?://')
      or (p_filter = 'mentions' and body ~ '@[a-zA-Z0-9_]{3,20}')
    )
  order by created_at desc
  limit 100;
$$;

grant execute on function public.search_messages(uuid, text, text) to authenticated;

-- ------------------------------------------------------------
-- SECTION 4: Read-receipt helper — for a given message, has a specific
-- other user read it (their last_read_at is at/after this message)?
-- Used for private-chat "seen" ticks and group "seen by N".
-- ------------------------------------------------------------
create or replace function public.get_message_read_count(p_message_id uuid)
returns integer
language sql
security definer
stable
as $$
  select count(*)::integer
  from public.message_reads r
  join public.chat_messages m on m.id = p_message_id
  where r.channel_id = m.channel_id
    and r.user_id <> m.sender_id
    and r.last_read_at >= m.created_at;
$$;

grant execute on function public.get_message_read_count(uuid) to authenticated;

-- ------------------------------------------------------------
-- SECTION 5: Pinned messages across every channel the user belongs to
-- (Pinned Messages page).
-- ------------------------------------------------------------
create or replace function public.get_my_pinned_messages()
returns setof public.chat_messages
language sql
security definer
stable
as $$
  select m.* from public.chat_messages m
  where m.is_pinned = true and m.is_deleted = false
    and public.is_channel_member(m.channel_id)
  order by m.pinned_at desc;
$$;

grant execute on function public.get_my_pinned_messages() to authenticated;
-- ------------------------------------------------------------
-- SECTION 6: Efficient total-unread-count for the navbar badge — a
-- single set-based query instead of looping per-channel client-side
-- (which is what useChatChannels does for the full sidebar; this is
-- the lightweight version for a badge that renders on every page).
-- ------------------------------------------------------------
create or replace function public.get_unread_chat_count()
returns integer
language sql
security definer
stable
as $$
  select count(*)::integer
  from public.chat_messages m
  where m.sender_id <> auth.uid()
    and public.is_channel_member(m.channel_id)
    and m.created_at > coalesce(
      (select last_read_at from public.message_reads r where r.channel_id = m.channel_id and r.user_id = auth.uid()),
      '1970-01-01'
    );
$$;

grant execute on function public.get_unread_chat_count() to authenticated;
