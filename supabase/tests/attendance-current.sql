-- Run in a disposable database with the attendance migrations applied.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a2000000-0000-4000-8000-000000000001', 'current-owner@example.invalid'),
  ('a2000000-0000-4000-8000-000000000002', 'current-worker@example.invalid');
INSERT INTO public.stores (id, owner_id, name, timezone, status, is_active) VALUES
  ('b2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'Current attendance test', 'UTC', 'ACTIVE', true);
INSERT INTO public.attendance_records (id, store_id, member_id, account_id, work_date, clock_in_at, break_seconds) VALUES
  ('f2000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', gen_random_uuid(), 'a2000000-0000-4000-8000-000000000002', (now() AT TIME ZONE 'UTC')::date, now() - interval '2 hours', 900);
INSERT INTO public.attendance_breaks (attendance_id, start_at) VALUES
  ('f2000000-0000-4000-8000-000000000001', now() - interval '10 minutes');

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  result jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000002', true);
  result := public.attendance_current();
  ASSERT result->>'store_id' = 'b2000000-0000-4000-8000-000000000001';
  ASSERT (result->>'worked_seconds')::integer = 5700;
  ASSERT (result->>'break_elapsed_seconds')::integer = 600;
  PERFORM set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);
  ASSERT public.attendance_current() IS NULL, 'Even a store owner can only read their own open shift';
  ASSERT NOT has_function_privilege('anon', 'public.attendance_current()', 'EXECUTE');
END;
$$;

RESET ROLE;
UPDATE public.attendance_breaks SET end_at = now() WHERE attendance_id = 'f2000000-0000-4000-8000-000000000001';
UPDATE public.attendance_records SET break_seconds = 1500 WHERE id = 'f2000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  result jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000002', true);
  result := public.attendance_current();
  ASSERT (result->>'worked_seconds')::integer = 5700;
  ASSERT result->'break_elapsed_seconds' = 'null'::jsonb;
END;
$$;

RESET ROLE;
UPDATE public.attendance_records SET clock_out_at = now() WHERE id = 'f2000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  ASSERT public.attendance_current() IS NULL;
END;
$$;

ROLLBACK;
