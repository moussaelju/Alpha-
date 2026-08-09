-- ============================================================
-- Alpha.Qudrat — Migration 0009 (Authentication Refactor: remove
-- mandatory phone/OTP, hardcode the single Super Admin email)
-- Additive/corrective only. Run after 0008_phase7_performance_indexes.sql.
-- ============================================================

-- ------------------------------------------------------------
-- SECTION 1: handle_new_user — redefined (same trigger, same
-- signature) to drop the phone-OTP-consuming logic entirely (that
-- flow no longer exists in the app) and to auto-assign super_admin to
-- exactly one hardcoded email at signup time, with no manual DB
-- config step required.
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url, gender, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)) || '_' || substr(new.id::text, 1, 4),
    new.raw_user_meta_data->>'avatar_url',
    nullif(new.raw_user_meta_data->>'gender', '')::gender_type,
    nullif(new.raw_user_meta_data->>'full_name', ''),
    case when lower(new.email) = 'baselehab4893@gmail.com' then 'super_admin'::user_role else 'student'::user_role end
  );
  return new;
end;
$$ language plpgsql security definer;

-- ------------------------------------------------------------
-- SECTION 2: enforce_single_admin — redefined (same trigger, same
-- signature) to check against the hardcoded email directly instead of
-- a Postgres setting (app.super_admin_email) that required a manual
-- `alter database ... set` step and was a source of confusion when
-- left unconfigured. This is now self-contained: no manual database
-- edits are needed for the super-admin assignment to work.
-- ------------------------------------------------------------
create or replace function public.enforce_single_admin()
returns trigger as $$
begin
  if new.role = 'super_admin' then
    if (select lower(email) from auth.users where id = new.id) is distinct from 'baselehab4893@gmail.com' then
      raise exception 'Only the designated super admin account may hold this role';
    end if;
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- ------------------------------------------------------------
-- SECTION 3: One-time reconciliation for accounts that already exist.
-- Order matters: demote first so the partial unique index
-- (one_super_admin_only) never sees two super_admin rows at once,
-- then promote the designated email if that account already registered.
-- ------------------------------------------------------------
update public.profiles p
set role = 'student'
where p.role = 'super_admin'
  and p.id <> coalesce((select id from auth.users where lower(email) = 'baselehab4893@gmail.com'), '00000000-0000-0000-0000-000000000000');

update public.profiles p
set role = 'super_admin'
where p.id = (select id from auth.users where lower(email) = 'baselehab4893@gmail.com')
  and p.role <> 'super_admin';
