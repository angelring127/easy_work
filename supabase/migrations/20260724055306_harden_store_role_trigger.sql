CREATE OR REPLACE FUNCTION public.add_master_to_user_store_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_store_roles (
    user_id,
    store_id,
    role,
    status,
    is_default_store,
    granted_at
  ) VALUES (
    NEW.owner_id,
    NEW.id,
    'MASTER',
    'ACTIVE',
    TRUE,
    NEW.created_at
  )
  ON CONFLICT (user_id, store_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.add_master_to_user_store_roles() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_master_to_user_store_roles()
  TO authenticated, service_role;
