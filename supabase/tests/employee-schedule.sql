-- Run in a disposable database after applying the employee schedule migration.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a3000000-0000-4000-8000-000000000001', 'schedule-manager@example.invalid'),
  ('a3000000-0000-4000-8000-000000000002', 'schedule-worker@example.invalid'),
  ('a3000000-0000-4000-8000-000000000003', 'schedule-other-worker@example.invalid');
INSERT INTO public.stores (id, owner_id, name, timezone, status, is_active)
SELECT id::uuid, 'a3000000-0000-4000-8000-000000000001', name, 'UTC', 'ACTIVE', true
FROM (VALUES
  ('b3000000-0000-4000-8000-000000000001', 'Granville'),
  ('b3000000-0000-4000-8000-000000000002', 'Kitsilano'),
  ('b3000000-0000-4000-8000-000000000003', 'Expired store')
) AS stores(id, name);

INSERT INTO public.user_store_roles (store_id, user_id, role, status, temporary_end_date)
SELECT id, 'a3000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE',
  CASE WHEN name = 'Expired store' THEN current_date - 1 END
FROM public.stores WHERE id::text LIKE 'b3000000-%';
INSERT INTO public.user_store_roles (store_id, user_id, role, status)
VALUES ('b3000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000003', 'PART_TIMER', 'ACTIVE');

INSERT INTO public.store_users (store_id, user_id, name, role, is_active, is_guest)
SELECT role.store_id, role.user_id, 'Test worker', 'PART_TIMER', true, false
FROM public.user_store_roles role
WHERE role.user_id IN ('a3000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000003')
  AND NOT EXISTS (
    SELECT 1 FROM public.store_users m WHERE m.store_id = role.store_id AND m.user_id = role.user_id AND m.is_active
  );

INSERT INTO public.work_items (id, store_id, name, start_min, end_min, unpaid_break_min)
SELECT replace(id::text, 'b3000000', 'd3000000')::uuid, id, name || ' shift', 540, 840, 30
FROM public.stores WHERE id::text LIKE 'b3000000-%';

DO $$
DECLARE
  workday date := date_trunc('week', current_date)::date - 7;
  account uuid := 'a3000000-0000-4000-8000-000000000002';
  owner uuid := 'a3000000-0000-4000-8000-000000000001';
  store_a uuid := 'b3000000-0000-4000-8000-000000000001';
  store_b uuid := 'b3000000-0000-4000-8000-000000000002';
  store_c uuid := 'b3000000-0000-4000-8000-000000000003';
  member_a uuid;
  member_b uuid;
  member_c uuid;
  member_other uuid;
BEGIN
  SELECT id INTO STRICT member_a FROM public.store_users WHERE store_id = store_a AND user_id = account AND is_active;
  SELECT id INTO STRICT member_b FROM public.store_users WHERE store_id = store_b AND user_id = account AND is_active;
  SELECT id INTO STRICT member_c FROM public.store_users WHERE store_id = store_c AND user_id = account AND is_active;
  SELECT id INTO STRICT member_other FROM public.store_users WHERE store_id = store_b AND user_id = 'a3000000-0000-4000-8000-000000000003' AND is_active;

  INSERT INTO public.schedule_assignments (id, store_id, user_id, work_item_id, date, start_time, end_time, status, created_by) VALUES
    ('e3000000-0000-4000-8000-000000000001', store_a, member_a, 'd3000000-0000-4000-8000-000000000001', workday, '09:00', '13:00', 'ASSIGNED', owner),
    ('e3000000-0000-4000-8000-000000000002', store_b, member_b, 'd3000000-0000-4000-8000-000000000002', workday, '16:00', '21:00', 'CONFIRMED', owner),
    ('e3000000-0000-4000-8000-000000000003', store_c, member_c, 'd3000000-0000-4000-8000-000000000003', workday, '22:00', '23:00', 'CONFIRMED', owner),
    ('e3000000-0000-4000-8000-000000000004', store_b, member_other, 'd3000000-0000-4000-8000-000000000002', workday, '15:00', '16:00', 'CONFIRMED', owner),
    ('e3000000-0000-4000-8000-000000000005', store_b, member_b, 'd3000000-0000-4000-8000-000000000002', current_date + 8, '10:00', '14:00', 'CONFIRMED', owner),
    ('e3000000-0000-4000-8000-000000000006', store_b, member_b, 'd3000000-0000-4000-8000-000000000002', current_date + 9, '20:00', '24:00', 'CONFIRMED', owner);

  INSERT INTO public.attendance_records (id, store_id, member_id, account_id, work_date, clock_in_at, clock_out_at, break_seconds) VALUES
    ('f3000000-0000-4000-8000-000000000001', store_a, member_a, account, workday, now() - interval '6 hours', now() - interval '2 hours', 1800),
    ('f3000000-0000-4000-8000-000000000002', store_b, member_b, account, workday, now() - interval '2 hours', NULL, 900),
    ('f3000000-0000-4000-8000-000000000003', store_c, member_c, account, workday, now() - interval '7 hours', now() - interval '6 hours', 0);
  INSERT INTO public.attendance_breaks (attendance_id, start_at) VALUES
    ('f3000000-0000-4000-8000-000000000002', now() - interval '15 minutes');
END;
$$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'a3000000-0000-4000-8000-000000000001', true);
UPDATE public.schedule_assignments SET start_time = '10:00', end_time = '14:00' WHERE id = 'e3000000-0000-4000-8000-000000000001';
UPDATE public.schedule_assignments SET status = 'CONFIRMED' WHERE id = 'e3000000-0000-4000-8000-000000000001';
UPDATE public.schedule_assignments SET start_time = '17:00', end_time = '22:00' WHERE id = 'e3000000-0000-4000-8000-000000000002';
UPDATE public.schedule_assignments SET start_time = '17:00', end_time = '22:00' WHERE id = 'e3000000-0000-4000-8000-000000000002';
UPDATE public.schedule_assignments SET start_time = '17:30', end_time = '22:30' WHERE id = 'e3000000-0000-4000-8000-000000000002';
UPDATE public.schedule_assignments SET end_time = '00:00' WHERE id = 'e3000000-0000-4000-8000-000000000006';

DO $$
DECLARE
  workday date := date_trunc('week', current_date)::date - 7;
  result jsonb;
  notice_id uuid;
BEGIN
  ASSERT NOT has_table_privilege('authenticated', 'public.employee_schedule_changes', 'SELECT');
  ASSERT NOT has_function_privilege('anon', 'public.employee_schedule_overview(date)', 'EXECUTE');
  ASSERT NOT has_function_privilege('authenticated', 'public.record_employee_schedule_change()', 'EXECUTE');
  ASSERT jsonb_array_length(public.employee_schedule_overview(workday)->'changes') = 0, 'A manager sees only their own alerts';

  PERFORM set_config('request.jwt.claim.sub', 'a3000000-0000-4000-8000-000000000002', true);
  result := public.employee_schedule_overview(workday + 2);
  ASSERT (result->>'week_start')::date = workday;
  ASSERT jsonb_array_length(result->'shifts') = 2, 'Only this employee in their two accessible stores';
  ASSERT (result->>'planned_seconds')::integer = 28800;
  ASSERT (result->>'actual_seconds')::integer = 18000, 'Deduct completed and active breaks across stores';
  ASSERT result->'next_shift'->>'store_name' = 'Kitsilano';
  ASSERT jsonb_array_length(result->'changes') = 2, 'No draft, first confirmation, repeated update or equivalent midnight alert';
  ASSERT result->'changes'->0->>'previous_start' = '17:00:00';
  ASSERT result->'changes'->0->>'new_start' = '17:30:00';
  ASSERT result->'changes'->0->>'new_end' = '22:30:00';
  ASSERT result->'changes'->0->>'can_open' = 'true';
  ASSERT result->'shifts'->1->>'time_changed' = 'true';
  notice_id := (result->'changes'->0->>'id')::uuid;

  PERFORM set_config('request.jwt.claim.sub', 'a3000000-0000-4000-8000-000000000003', true);
  ASSERT NOT public.employee_schedule_mark_read(notice_id);
  ASSERT jsonb_array_length(public.employee_schedule_overview(workday)->'changes') = 0;

  PERFORM set_config('request.jwt.claim.sub', 'a3000000-0000-4000-8000-000000000002', true);
  ASSERT public.employee_schedule_mark_read(notice_id);
  ASSERT public.employee_schedule_mark_read(notice_id);
  result := public.employee_schedule_overview(workday);
  ASSERT result->'changes'->1->>'read_at' IS NOT NULL;
END;
$$;

RESET ROLE;
UPDATE public.user_store_roles SET temporary_end_date = current_date - 1
WHERE store_id = 'b3000000-0000-4000-8000-000000000002' AND user_id = 'a3000000-0000-4000-8000-000000000002';
SET LOCAL ROLE authenticated;
DO $$
DECLARE result jsonb;
BEGIN
  result := public.employee_schedule_overview(current_date - 7);
  ASSERT jsonb_array_length(result->'shifts') = 1;
  ASSERT jsonb_array_length(result->'changes') = 0, 'An expired membership revokes access to the alerts';
END;
$$;

ROLLBACK;
