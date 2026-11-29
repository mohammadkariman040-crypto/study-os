-- Study OS account approval + three-device registry.
-- Additive migration. Does not delete users, sync rows, or learning data.

alter table public.study_os_user_profiles
  add column if not exists approval_status text not null default 'pending',
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists rejection_reason text;

alter table public.study_os_user_profiles
  drop constraint if exists study_os_user_profiles_approval_status_check;
alter table public.study_os_user_profiles
  add constraint study_os_user_profiles_approval_status_check
  check (approval_status in ('pending','approved','rejected'));

-- Preserve access for legacy Auth users who already had a cloud snapshot but
-- never received a profile row from the v93 trigger. Accounts without prior
-- cloud data are inserted as pending and still require primary-admin approval.
insert into public.study_os_user_profiles(user_id, email, role, approved, approval_status, reviewed_at)
select u.id,
       lower(u.email),
       'user',
       (s.user_id is not null),
       case when s.user_id is not null then 'approved' else 'pending' end,
       case when s.user_id is not null then now() else null end
  from auth.users u
  left join public.study_os_sync s on s.user_id = u.id
on conflict (user_id) do nothing;

update public.study_os_user_profiles
   set approval_status = case when approved then 'approved' else 'pending' end
 where approval_status = 'pending' and approved = true;

create table if not exists public.study_os_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_key text not null check (length(device_key) between 20 and 128),
  device_label text not null default 'دستگاه',
  device_type text not null default 'unknown' check (device_type in ('desktop','tablet','phone','unknown')),
  status text not null default 'active' check (status in ('active','revoked')),
  current_section text not null default 'داخل سامانه',
  activity_state text not null default 'active' check (activity_state in ('active','idle','background')),
  sync_signal_at timestamptz,
  last_seen_at timestamptz not null default now(),
  online_until timestamptz not null default (now() + interval '60 seconds'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique(user_id, device_key)
);

alter table public.study_os_devices add column if not exists sync_signal_at timestamptz;

create index if not exists study_os_devices_user_status_idx
  on public.study_os_devices(user_id, status, last_seen_at desc);

alter table public.study_os_devices enable row level security;
revoke all on public.study_os_devices from anon, authenticated;
grant select on public.study_os_devices to authenticated;

drop policy if exists "study_os_devices_owner_or_admin_read" on public.study_os_devices;
create policy "study_os_devices_owner_or_admin_read"
  on public.study_os_devices for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.study_os_user_profiles p
       where p.user_id = auth.uid() and p.role = 'admin' and p.approved = true and p.approval_status = 'approved'
    )
  );

-- All mutations go through these authenticated, SECURITY DEFINER RPCs. The
-- per-user advisory lock makes the three-device cap safe under simultaneous logins.
create or replace function public.study_os_register_device(
  p_device_key text,
  p_device_label text default 'دستگاه',
  p_device_type text default 'unknown'
)
returns table(allowed boolean, device_count integer, max_devices integer, device_id uuid, error_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_count integer;
  v_id uuid;
  v_status text;
  v_type text := case when p_device_type in ('desktop','tablet','phone') then p_device_type else 'unknown' end;
  v_label text := left(coalesce(nullif(trim(p_device_label), ''), 'دستگاه'), 48);
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_device_key is null or length(p_device_key) < 20 or length(p_device_key) > 128 then
    raise exception 'Invalid device identifier';
  end if;
  if not exists (
    select 1 from public.study_os_user_profiles p
     where p.user_id = v_user_id and p.approved = true and p.approval_status = 'approved'
  ) then
    return query select false, 0, 3, null::uuid, 'approval_required';
    return;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));
  select d.id, d.status into v_id, v_status
    from public.study_os_devices d
   where d.user_id = v_user_id and d.device_key = p_device_key
   for update;

  select count(*)::integer into v_count
    from public.study_os_devices d
   where d.user_id = v_user_id and d.status = 'active';

  if v_id is not null and v_status = 'active' then
    update public.study_os_devices d
       set device_label = v_label, device_type = v_type,
           last_seen_at = now(), online_until = now() + interval '60 seconds',
           current_section = 'داخل سامانه', activity_state = 'active', updated_at = now()
     where d.id = v_id;
    return query select true, v_count, 3, v_id, null::text;
    return;
  end if;

  -- A revoked browser identity must not silently re-register itself on next login.
  -- Re-activation is an explicit action from another authorized device/admin.
  if v_id is not null and v_status = 'revoked' then
    return query select false, v_count, 3, v_id, 'device_revoked';
    return;
  end if;

  if v_count >= 3 then
    return query select false, v_count, 3, null::uuid, 'device_limit';
    return;
  end if;

  insert into public.study_os_devices(user_id, device_key, device_label, device_type, status, last_seen_at, online_until, revoked_at, updated_at)
  values (v_user_id, p_device_key, v_label, v_type, 'active', now(), now() + interval '60 seconds', null, now())
  on conflict (user_id, device_key) do update
    set device_label = excluded.device_label,
        device_type = excluded.device_type,
        status = 'active', revoked_at = null,
        last_seen_at = now(), online_until = now() + interval '60 seconds', updated_at = now()
  returning id into v_id;

  select count(*)::integer into v_count
    from public.study_os_devices d
   where d.user_id = v_user_id and d.status = 'active';
  return query select true, v_count, 3, v_id, null::text;
end;
$$;

create or replace function public.study_os_device_heartbeat(
  p_device_key text,
  p_current_section text default 'داخل سامانه',
  p_activity_state text default 'active'
)
returns table(ok boolean, last_seen_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_changed integer := 0; v_seen timestamptz := now();
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.study_os_user_profiles p where p.user_id = auth.uid() and p.approved = true and p.approval_status = 'approved') then
    return query select false, null::timestamptz;
    return;
  end if;
  update public.study_os_devices d
     set last_seen_at = v_seen,
         online_until = v_seen + interval '60 seconds',
         current_section = left(coalesce(nullif(trim(p_current_section), ''), 'داخل سامانه'), 48),
         activity_state = case when p_activity_state in ('active','idle','background') then p_activity_state else 'active' end,
         updated_at = v_seen
   where d.user_id = auth.uid() and d.device_key = p_device_key and d.status = 'active';
  get diagnostics v_changed = row_count;
  return query select (v_changed = 1), case when v_changed = 1 then v_seen else null::timestamptz end;
end;
$$;

create or replace function public.study_os_revoke_device(p_device_key text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_changed integer := 0;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.study_os_devices d
     set status = 'revoked', revoked_at = now(), online_until = now(), updated_at = now()
   where d.user_id = auth.uid() and d.device_key = p_device_key and d.status = 'active';
  get diagnostics v_changed = row_count;
  return v_changed = 1;
end;
$$;

create or replace function public.study_os_restore_device(p_device_id uuid)
returns table(restored boolean, device_count integer, max_devices integer, error_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_user uuid;
  v_status text;
  v_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.study_os_user_profiles p where p.user_id = v_user_id and p.approved = true and p.approval_status = 'approved') then
    raise exception 'Account approval required';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));
  select d.user_id, d.status into v_target_user, v_status
    from public.study_os_devices d where d.id = p_device_id and d.user_id = v_user_id for update;
  if not found then return query select false, 0, 3, 'device_not_found'; return; end if;
  select count(*)::integer into v_count from public.study_os_devices d where d.user_id = v_user_id and d.status = 'active';
  if v_status = 'active' then return query select true, v_count, 3, null::text; return; end if;
  if v_count >= 3 then return query select false, v_count, 3, 'device_limit'; return; end if;
  update public.study_os_devices d
     set status = 'active', revoked_at = null, last_seen_at = now(), online_until = now(),
         activity_state = 'background', updated_at = now()
   where d.id = p_device_id and d.user_id = v_user_id;
  return query select true, v_count + 1, 3, null::text;
end;
$$;

-- Service-role-only helper used by the primary-admin Edge Function to restore
-- another account's revoked device without bypassing the serialized device cap.
create or replace function public.study_os_admin_restore_device(p_admin_user_id uuid, p_device_id uuid)
returns table(restored boolean, device_count integer, max_devices integer, error_code text, owner_user_id uuid)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner_id uuid;
  v_status text;
  v_count integer;
begin
  if not exists (
    select 1 from public.study_os_user_profiles p
     where p.user_id = p_admin_user_id and p.role = 'admin' and p.approved = true and p.approval_status = 'approved'
  ) then raise exception 'Primary admin approval required'; end if;
  select d.user_id into v_owner_id from public.study_os_devices d where d.id = p_device_id;
  if not found then return query select false, 0, 3, 'device_not_found', null::uuid; return; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_owner_id::text, 0));
  select d.status into v_status from public.study_os_devices d where d.id = p_device_id and d.user_id = v_owner_id for update;
  if not found then return query select false, 0, 3, 'device_not_found', null::uuid; return; end if;
  select count(*)::integer into v_count from public.study_os_devices d where d.user_id = v_owner_id and d.status = 'active';
  if v_status = 'active' then return query select true, v_count, 3, null::text, v_owner_id; return; end if;
  if v_count >= 3 then return query select false, v_count, 3, 'device_limit', v_owner_id; return; end if;
  update public.study_os_devices d
     set status = 'active', revoked_at = null, last_seen_at = now(), online_until = now(),
         activity_state = 'background', updated_at = now()
   where d.id = p_device_id and d.user_id = v_owner_id;
  return query select true, v_count + 1, 3, null::text, v_owner_id;
end;
$$;

revoke all on function public.study_os_register_device(text,text,text) from public, anon;
revoke all on function public.study_os_device_heartbeat(text,text,text) from public, anon;
revoke all on function public.study_os_revoke_device(text) from public, anon;
revoke all on function public.study_os_restore_device(uuid) from public, anon;
revoke all on function public.study_os_admin_restore_device(uuid,uuid) from public, anon, authenticated;
grant execute on function public.study_os_register_device(text,text,text) to authenticated;
grant execute on function public.study_os_device_heartbeat(text,text,text) to authenticated;
grant execute on function public.study_os_revoke_device(text) to authenticated;
grant execute on function public.study_os_restore_device(uuid) to authenticated;
grant execute on function public.study_os_admin_restore_device(uuid,uuid) to service_role;

-- Pending or rejected accounts cannot read or write their shared learning snapshot.
drop policy if exists "Users can read their own Study OS sync row" on public.study_os_sync;
drop policy if exists "Users can insert their own Study OS sync row" on public.study_os_sync;
drop policy if exists "Users can update their own Study OS sync row" on public.study_os_sync;
create policy "Approved users can read their own Study OS sync row"
  on public.study_os_sync for select to authenticated
  using (
    auth.uid() = user_id and exists (
      select 1 from public.study_os_user_profiles p
       where p.user_id = auth.uid() and p.approved = true and p.approval_status = 'approved'
    )
  );
create policy "Approved users can insert their own Study OS sync row"
  on public.study_os_sync for insert to authenticated
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.study_os_user_profiles p
       where p.user_id = auth.uid() and p.approved = true and p.approval_status = 'approved'
    )
  );
create policy "Approved users can update their own Study OS sync row"
  on public.study_os_sync for update to authenticated
  using (
    auth.uid() = user_id and exists (
      select 1 from public.study_os_user_profiles p
       where p.user_id = auth.uid() and p.approved = true and p.approval_status = 'approved'
    )
  )
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.study_os_user_profiles p
       where p.user_id = auth.uid() and p.approved = true and p.approval_status = 'approved'
    )
  );

drop function if exists public.study_os_sync_save(jsonb, timestamptz);

create or replace function public.study_os_sync_read(p_device_key text)
returns table(payload jsonb, updated_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.study_os_user_profiles p
     where p.user_id = v_user_id and p.approved = true and p.approval_status = 'approved'
  ) then raise exception 'Account approval required'; end if;
  if not exists (
    select 1 from public.study_os_devices d
     where d.user_id = v_user_id and d.device_key = p_device_key and d.status = 'active'
  ) then raise exception 'Device is not registered or has been revoked'; end if;
  return query select s.payload, s.updated_at
    from public.study_os_sync s where s.user_id = v_user_id;
end;
$$;

create or replace function public.study_os_sync_save(
  p_payload jsonb,
  p_expected_updated_at timestamptz,
  p_device_key text
)
returns table(saved boolean, updated_at timestamptz, payload jsonb)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_changed integer := 0;
  v_row public.study_os_sync%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.study_os_user_profiles p
     where p.user_id = v_user_id and p.approved = true and p.approval_status = 'approved'
  ) then raise exception 'Account approval required'; end if;
  if not exists (
    select 1 from public.study_os_devices d
     where d.user_id = v_user_id and d.device_key = p_device_key and d.status = 'active'
  ) then raise exception 'Device is not registered or has been revoked'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Study OS payload must be a JSON object';
  end if;
  if p_expected_updated_at is null then
    insert into public.study_os_sync(user_id, payload, updated_at)
    values (v_user_id, p_payload, clock_timestamp())
    on conflict (user_id) do nothing;
  else
    update public.study_os_sync
       set payload = p_payload, updated_at = clock_timestamp()
     where user_id = v_user_id and updated_at = p_expected_updated_at;
  end if;
  get diagnostics v_changed = row_count;
  select * into v_row from public.study_os_sync where user_id = v_user_id;
  if not found then raise exception 'Study OS cloud row was not found'; end if;
  if v_changed = 1 then
    update public.study_os_devices d
       set sync_signal_at = v_row.updated_at, updated_at = clock_timestamp()
     where d.user_id = v_user_id and d.device_key = p_device_key and d.status = 'active';
  end if;
  return query select (v_changed = 1), v_row.updated_at, v_row.payload;
end;
$$;

-- A tiny version marker lets active devices detect remote edits without granting
-- browser clients SELECT access to the private educational snapshot table.
create or replace function public.study_os_sync_version(p_device_key text)
returns table(updated_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.study_os_user_profiles p
     where p.user_id = v_user_id and p.approved = true and p.approval_status = 'approved'
  ) then raise exception 'Account approval required'; end if;
  if not exists (
    select 1 from public.study_os_devices d
     where d.user_id = v_user_id and d.device_key = p_device_key and d.status = 'active'
  ) then raise exception 'Device is not registered or has been revoked'; end if;
  return query select s.updated_at from public.study_os_sync s where s.user_id = v_user_id;
end;
$$;

-- Clients must use the device-checked RPCs instead of selecting the sync table directly.
revoke all on table public.study_os_sync from anon, authenticated;
revoke all on function public.study_os_sync_read(text) from public, anon;
revoke all on function public.study_os_sync_version(text) from public, anon;
revoke all on function public.study_os_sync_save(jsonb, timestamptz, text) from public, anon;
grant execute on function public.study_os_sync_read(text) to authenticated;
grant execute on function public.study_os_sync_version(text) to authenticated;
grant execute on function public.study_os_sync_save(jsonb, timestamptz, text) to authenticated;

-- Enable database change events for the shared device status view.
do $$
begin
  alter publication supabase_realtime add table public.study_os_devices;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

comment on table public.study_os_devices is
  'Up to three explicitly registered Study OS browser/device installations per approved account. Online status is derived from online_until; sync_signal_at is a payload-free Realtime change marker.';

notify pgrst, 'reload schema';
