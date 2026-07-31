CREATE OR REPLACE FUNCTION public.trigger_create_store_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.create_default_store_settings(NEW.id);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trigger_create_store_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.trigger_create_store_settings()
  TO authenticated, service_role;
