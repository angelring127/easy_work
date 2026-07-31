CREATE OR REPLACE FUNCTION public.ensure_store_user_exists()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'ACTIVE' THEN
    INSERT INTO public.store_users (
      store_id,
      user_id,
      role,
      is_guest,
      is_active,
      granted_by,
      granted_at
    ) VALUES (
      NEW.store_id,
      NEW.user_id,
      NEW.role,
      FALSE,
      TRUE,
      NEW.user_id,
      NEW.granted_at
    )
    ON CONFLICT (store_id, user_id, is_active)
      WHERE is_active = TRUE AND user_id IS NOT NULL
    DO UPDATE SET role = NEW.role;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_store_user_exists() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_store_user_exists()
  TO authenticated, service_role;
