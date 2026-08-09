-- ============================================================
-- Alpha.Qudrat — Migration 0001 (Phase 2: Complete Admin CMS)
-- Additive only. Run after supabase/schema.sql (Phase 0 baseline).
-- ============================================================

-- ------------------------------------------------------------
-- STORAGE BUCKETS
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('question-images', 'question-images', true),
  ('avatars', 'avatars', true),
  ('backups', 'backups', false)
on conflict (id) do nothing;

-- question-images: public read, admin-only write
create policy "question_images_public_read"
  on storage.objects for select
  using (bucket_id = 'question-images');

create policy "question_images_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'question-images' and public.is_admin());

create policy "question_images_admin_update"
  on storage.objects for update
  using (bucket_id = 'question-images' and public.is_admin());

create policy "question_images_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'question-images' and public.is_admin());

-- avatars: public read, a user may only write their own file
-- (path convention: avatars/{user_id}.{ext})
create policy "avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatars_own_write"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_own_update"
  on storage.objects for update
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_own_delete"
  on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- backups: private, no client policy at all — only the service role
-- (used from the export flow) can read/write it.

-- ------------------------------------------------------------
-- ANNOUNCEMENTS: missing admin delete policy
-- ------------------------------------------------------------
create policy "announcements_admin_delete" on public.announcements
  for delete using (public.is_admin());

-- ------------------------------------------------------------
-- RPC: admin_import_questions
-- Atomic-per-row bulk import used by the Bulk Import wizard.
-- Accepts a jsonb array of:
--   { section_slug, body, image_url, explanation, difficulty, tags[],
--     choices: [{ body, is_correct, order_index }] }
-- Each row is inserted in its own sub-transaction (via exception
-- block) so one bad row doesn't abort the whole batch. Returns a
-- summary the client renders as the import report.
-- ------------------------------------------------------------
create or replace function public.admin_import_questions(payload jsonb)
returns jsonb as $$
declare
  item jsonb;
  choice jsonb;
  v_question_id uuid;
  v_section_id uuid;
  v_correct_count int;
  inserted_count int := 0;
  errors jsonb := '[]'::jsonb;
  idx int := 0;
begin
  if not public.is_admin() then
    raise exception 'Only the super admin may import questions';
  end if;

  for item in select * from jsonb_array_elements(payload)
  loop
    idx := idx + 1;

    begin
      select id into v_section_id from public.sections where slug = (item->>'section_slug');

      if v_section_id is null then
        errors := errors || jsonb_build_object(
          'row', idx, 'error', 'Unknown section_slug: ' || coalesce(item->>'section_slug', '(empty)'));
        continue;
      end if;

      if item->'choices' is null or jsonb_array_length(item->'choices') <> 4 then
        errors := errors || jsonb_build_object('row', idx, 'error', 'Each question needs exactly 4 choices');
        continue;
      end if;

      select count(*) into v_correct_count
      from jsonb_array_elements(item->'choices') c
      where (c->>'is_correct')::boolean is true;

      if v_correct_count <> 1 then
        errors := errors || jsonb_build_object('row', idx, 'error', 'Exactly one choice must be marked correct');
        continue;
      end if;

      insert into public.questions (section_id, body, image_url, explanation, difficulty, tags, created_by)
      values (
        v_section_id,
        item->>'body',
        nullif(item->>'image_url', ''),
        item->>'explanation',
        coalesce(nullif(item->>'difficulty', '')::difficulty, 'medium'),
        coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(item->'tags', '[]'::jsonb)) x), '{}'),
        auth.uid()
      )
      returning id into v_question_id;

      for choice in select * from jsonb_array_elements(item->'choices')
      loop
        insert into public.choices (question_id, body, is_correct, order_index)
        values (
          v_question_id,
          choice->>'body',
          coalesce((choice->>'is_correct')::boolean, false),
          coalesce((choice->>'order_index')::int, 0)
        );
      end loop;

      inserted_count := inserted_count + 1;
    exception when others then
      errors := errors || jsonb_build_object('row', idx, 'error', sqlerrm);
    end;
  end loop;

  return jsonb_build_object('inserted', inserted_count, 'total', idx, 'errors', errors);
end;
$$ language plpgsql security definer;

-- ------------------------------------------------------------
-- RPC: admin_reorder_sections
-- Atomically applies a new order_index sequence.
-- ------------------------------------------------------------
create or replace function public.admin_reorder_sections(ordered_ids uuid[])
returns void as $$
declare
  sid uuid;
  idx int := 0;
begin
  if not public.is_admin() then
    raise exception 'Only the super admin may reorder sections';
  end if;

  foreach sid in array ordered_ids loop
    update public.sections set order_index = idx, updated_at = now() where id = sid;
    idx := idx + 1;
  end loop;
end;
$$ language plpgsql security definer;
