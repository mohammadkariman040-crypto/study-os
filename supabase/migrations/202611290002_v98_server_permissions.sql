-- Study OS v98: grant the server-side service role the explicit privileges
-- required by study-admin and study-ai. Browser users remain governed by RLS/RPCs.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.study_os_user_profiles,
  public.study_os_access_grants,
  public.study_os_access_audit,
  public.study_os_ai_usage_daily,
  public.study_os_devices,
  public.study_os_sync
to service_role;

grant execute on function public.study_os_admin_restore_device(uuid, uuid) to service_role;
grant execute on function public.study_os_consume_ai_quota(uuid, integer) to service_role;

-- This project currently has exactly one Auth account. Designate that sole
-- existing account as the primary Study OS admin; no other account is promoted.
do $$
declare v_users integer;
begin
  select count(*)::integer into v_users from auth.users;
  if v_users = 1 then
    update public.study_os_user_profiles p
       set role = 'admin',
           approved = true,
           approval_status = 'approved',
           reviewed_at = coalesce(p.reviewed_at, now()),
           updated_at = now()
     where p.user_id = (select u.id from auth.users u limit 1);
  end if;
end $$;

notify pgrst, 'reload schema';
