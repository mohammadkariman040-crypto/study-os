-- Study OS v108: reversible account suspension without deleting educational records.
-- The approved flag is switched off while an account is suspended. Device registration,
-- heartbeat, and study sync RPCs already require an approved profile and therefore fail closed.
alter table public.study_os_user_profiles
  add column if not exists access_suspended boolean not null default false,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_by uuid references auth.users(id) on delete set null;

comment on column public.study_os_user_profiles.access_suspended is
  'Primary-admin-controlled reversible access suspension. User and educational data are preserved.';
comment on column public.study_os_user_profiles.suspended_at is
  'Timestamp when Study OS access was suspended by the primary admin.';
comment on column public.study_os_user_profiles.suspended_by is
  'Primary admin who suspended Study OS access.';

create index if not exists study_os_profiles_suspended_idx
  on public.study_os_user_profiles (access_suspended)
  where access_suspended = true;
