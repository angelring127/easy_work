-- Run against a disposable database with the Workeasy migrations.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a7000000-0000-4000-8000-000000000001', 'push-manager@example.invalid'),
  ('a7000000-0000-4000-8000-000000000002', 'push-employee@example.invalid'),
  ('a7000000-0000-4000-8000-000000000003', 'push-other@example.invalid');

INSERT INTO auth.sessions (id, user_id) VALUES
  ('c7000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000002'),
  ('c7000000-0000-4000-8000-000000000002', 'a7000000-0000-4000-8000-000000000002'),
  ('c7000000-0000-4000-8000-000000000003', 'a7000000-0000-4000-8000-000000000003');

INSERT INTO public.stores (id, owner_id, name, timezone, status, is_active) VALUES
  ('b7000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000001', 'Kitsilano', 'UTC', 'ACTIVE', true);

INSERT INTO public.user_store_roles (store_id, user_id, role, status) VALUES
  ('b7000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE'),
  ('b7000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000003', 'PART_TIMER', 'ACTIVE');

INSERT INTO public.store_users (store_id, user_id, name, role, is_active, is_guest)
SELECT role.store_id, role.user_id, 'Push employee', 'PART_TIMER', true, false
FROM public.user_store_roles role
WHERE role.store_id = 'b7000000-0000-4000-8000-000000000001' AND role.role = 'PART_TIMER'
  AND NOT EXISTS (SELECT 1 FROM public.store_users m WHERE m.store_id = role.store_id AND m.user_id = role.user_id);

INSERT INTO public.work_items (id, store_id, name, start_min, end_min, unpaid_break_min) VALUES
  ('d7000000-0000-4000-8000-000000000001', 'b7000000-0000-4000-8000-000000000001', 'Push shift', 960, 1260, 0);

SET LOCAL ROLE service_role;
SELECT public.register_schedule_push(
  'a7000000-0000-4000-8000-000000000002', 'c7000000-0000-4000-8000-000000000001', NULL,
  'https://web.push.apple.com/fixture-a', 'fixture-device-a', 'fixture-a', 'ko');
SELECT public.register_schedule_push(
  'a7000000-0000-4000-8000-000000000002', 'c7000000-0000-4000-8000-000000000002', NULL,
  'https://fcm.googleapis.com/fixture-b', 'fixture-device-b', 'fixture-b', 'en');
SELECT public.register_schedule_push(
  'a7000000-0000-4000-8000-000000000003', 'c7000000-0000-4000-8000-000000000003', NULL,
  'https://fcm.googleapis.com/other', 'fixture-other', 'fixture-other', 'ja');

DO $$
BEGIN
  ASSERT public.register_schedule_push(
    'a7000000-0000-4000-8000-000000000003', 'c7000000-0000-4000-8000-000000000003', NULL,
    'https://fcm.googleapis.com/fixture-b', 'wrong', 'wrong', 'ja'
  ) IS NULL, 'Knowing an endpoint alone cannot transfer another device';
END;
$$;

RESET ROLE;
INSERT INTO public.schedule_assignments (id, store_id, user_id, work_item_id, date, start_time, end_time, status, created_by)
SELECT 'e7000000-0000-4000-8000-000000000001', store_id, id,
  'd7000000-0000-4000-8000-000000000001', current_date, '16:00', '21:00', 'ASSIGNED',
  'a7000000-0000-4000-8000-000000000001'
FROM public.store_users
WHERE store_id = 'b7000000-0000-4000-8000-000000000001' AND user_id = 'a7000000-0000-4000-8000-000000000002';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'a7000000-0000-4000-8000-000000000001', true);
UPDATE public.schedule_assignments SET status = 'CONFIRMED' WHERE id = 'e7000000-0000-4000-8000-000000000001';
UPDATE public.schedule_assignments SET start_time = '17:00', end_time = '22:00' WHERE id = 'e7000000-0000-4000-8000-000000000001';
UPDATE public.schedule_assignments SET start_time = '17:00', end_time = '22:00' WHERE id = 'e7000000-0000-4000-8000-000000000001';
RESET ROLE;

DO $$
DECLARE change_id uuid;
BEGIN
  ASSERT NOT has_table_privilege('authenticated', 'public.schedule_push_subscriptions', 'SELECT');
  ASSERT NOT has_table_privilege('authenticated', 'public.schedule_push_deliveries', 'SELECT');
  ASSERT NOT has_function_privilege('authenticated', 'public.claim_schedule_push()', 'EXECUTE');
  ASSERT NOT has_function_privilege('anon', 'public.employee_schedule_change_detail(uuid)', 'EXECUTE');
  ASSERT (SELECT count(*) FROM public.schedule_push_deliveries) = 2, 'Only the changed employee’s two devices';
  SELECT id INTO STRICT change_id FROM public.employee_schedule_changes WHERE assignment_id = 'e7000000-0000-4000-8000-000000000001';
  PERFORM set_config('test.change_id', change_id::text, true);
END;
$$;

INSERT INTO public.stores (id, owner_id, name, timezone, status, is_active)
VALUES ('b7000000-0000-4000-8000-000000000002', 'a7000000-0000-4000-8000-000000000001',
  'Malformed existing store', 'Invalid/Workeasy', 'ACTIVE', true);
INSERT INTO public.user_store_roles (store_id, user_id, role, status, temporary_end_date)
VALUES ('b7000000-0000-4000-8000-000000000002', 'a7000000-0000-4000-8000-000000000003',
  'PART_TIMER', 'ACTIVE', current_date + 1);
INSERT INTO public.employee_schedule_changes (
  account_id, store_id, assignment_id, work_date, previous_start, previous_end, new_start, new_end
)
VALUES ('a7000000-0000-4000-8000-000000000003', 'b7000000-0000-4000-8000-000000000002',
  gen_random_uuid(), current_date, '16:00', '21:00', '17:00', '22:00');

SET LOCAL ROLE service_role;
DO $$
BEGIN
  ASSERT public.accept_schedule_push_request('962e12d9-db93-4470-8752-3b427bbf699a');
  ASSERT NOT public.accept_schedule_push_request('962e12d9-db93-4470-8752-3b427bbf699a'), 'Replay rejected';
  ASSERT (SELECT count(*) FROM public.claim_schedule_push() WHERE attempts = 1 AND claim_token IS NOT NULL) = 2;
  ASSERT (SELECT count(*) FROM public.claim_schedule_push()) = 0, 'An active claim cannot be claimed again';
END;
$$;

RESET ROLE;
UPDATE public.schedule_push_deliveries SET available_at = now() - interval '1 second';
DELETE FROM auth.sessions WHERE id = 'c7000000-0000-4000-8000-000000000001';
SET LOCAL ROLE service_role;
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.claim_schedule_push() WHERE attempts = 2 AND locale = 'en') = 1,
    'Revoking one session removes only its device, while an expired claim retries';
END;
$$;

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  change_id uuid := current_setting('test.change_id')::uuid;
  result jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a7000000-0000-4000-8000-000000000003', true);
  ASSERT public.employee_schedule_change_detail(change_id) IS NULL, 'No access across employees at the same store';
  PERFORM set_config('request.jwt.claim.sub', 'a7000000-0000-4000-8000-000000000002', true);
  result := public.employee_schedule_change_detail(change_id);
  ASSERT result->>'previous_start' = '16:00:00' AND result->>'previous_end' = '21:00:00';
  ASSERT result->>'new_start' = '17:00:00' AND result->>'new_end' = '22:00:00';
  ASSERT result->>'can_open' = 'true';
END;
$$;
RESET ROLE;

UPDATE public.user_store_roles SET temporary_end_date = current_date - 1
WHERE store_id = 'b7000000-0000-4000-8000-000000000001' AND user_id = 'a7000000-0000-4000-8000-000000000002';
UPDATE public.schedule_push_deliveries SET available_at = now() - interval '1 second';
SET LOCAL ROLE service_role;
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.claim_schedule_push()) = 0, 'Revoked store access suppresses queued pushes';
  ASSERT (SELECT count(*) FROM public.schedule_push_deliveries) = 0;
END;
$$;
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  ASSERT public.employee_schedule_change_detail(current_setting('test.change_id')::uuid) IS NULL;
END;
$$;
ROLLBACK;
