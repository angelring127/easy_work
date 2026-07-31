CREATE OR REPLACE FUNCTION public.check_availability_conflicts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.schedule_assignments
    WHERE store_id = NEW.store_id
      AND user_id = NEW.user_id
      AND date = NEW.date
      AND status = 'ASSIGNED'
  ) THEN
    RAISE EXCEPTION
      'Cannot mark as unavailable: user already has assignments for this date';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_assignment_availability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.user_availability
    WHERE store_id = NEW.store_id
      AND user_id = NEW.user_id
      AND date = NEW.date
  ) THEN
    RAISE EXCEPTION 'Cannot assign: user is marked as unavailable for this date';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.check_availability_conflicts() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_assignment_availability() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_availability_conflicts()
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.check_assignment_availability()
  TO authenticated, service_role;
