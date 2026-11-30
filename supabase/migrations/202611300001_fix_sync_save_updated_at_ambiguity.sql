-- Study OS v113: avoid PL/pgSQL output-variable ambiguity in the optimistic sync update.
-- Keep the existing device checks, payload validation, conflict behavior and grants intact.
CREATE OR REPLACE FUNCTION public.study_os_sync_save(
  p_payload jsonb,
  p_expected_updated_at timestamptz,
  p_device_key text
)
RETURNS TABLE(saved boolean, updated_at timestamptz, payload jsonb)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_changed integer := 0;
  v_row public.study_os_sync%rowtype;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.study_os_user_profiles AS profile_row
     WHERE profile_row.user_id = v_user_id
       AND profile_row.approved = true
       AND profile_row.approval_status = 'approved'
  ) THEN
    RAISE EXCEPTION 'Account approval required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.study_os_devices AS device_row
     WHERE device_row.user_id = v_user_id
       AND device_row.device_key = p_device_key
       AND device_row.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Device is not registered or has been revoked';
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Study OS payload must be a JSON object';
  END IF;

  IF p_expected_updated_at IS NULL THEN
    INSERT INTO public.study_os_sync AS sync_row (user_id, payload, updated_at)
    VALUES (v_user_id, p_payload, clock_timestamp())
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    UPDATE public.study_os_sync AS sync_row
       SET payload = p_payload,
           updated_at = clock_timestamp()
     WHERE sync_row.user_id = v_user_id
       AND sync_row.updated_at = p_expected_updated_at;
  END IF;

  GET DIAGNOSTICS v_changed = ROW_COUNT;

  SELECT sync_row.*
    INTO v_row
    FROM public.study_os_sync AS sync_row
   WHERE sync_row.user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Study OS cloud row was not found';
  END IF;

  IF v_changed = 1 THEN
    UPDATE public.study_os_devices AS device_row
       SET sync_signal_at = v_row.updated_at,
           updated_at = clock_timestamp()
     WHERE device_row.user_id = v_user_id
       AND device_row.device_key = p_device_key
       AND device_row.status = 'active';
  END IF;

  RETURN QUERY
    SELECT (v_changed = 1), v_row.updated_at, v_row.payload;
END;
$$;

NOTIFY pgrst, 'reload schema';
