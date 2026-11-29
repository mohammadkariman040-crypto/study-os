-- Study OS v100: the private learning snapshot is accessed only through
-- device-checked SECURITY DEFINER RPCs. It must not be in the Realtime publication.
-- Device presence remains published separately through study_os_devices.
do $$
begin
  if exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'study_os_sync'
  ) then
    alter publication supabase_realtime drop table public.study_os_sync;
  end if;
exception
  when undefined_object then null;
end $$;

notify pgrst, 'reload schema';
