-- Restrict the SECURITY DEFINER event-trigger helper to trusted database execution.
-- The event trigger itself continues to invoke the function as its owner.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
