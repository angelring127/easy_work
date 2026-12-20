-- Run in a disposable database with both attendance migrations applied.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'analytics-manager@example.invalid'),
  ('a1000000-0000-4000-8000-000000000002', 'analytics-worker@example.invalid'),
  ('a1000000-0000-4000-8000-000000000003', 'analytics-other-owner@example.invalid');
INSERT INTO public.stores (id, owner_id, name, timezone, status, is_active) VALUES
  ('b1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Branch A', 'UTC', 'ACTIVE', true),
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000003', 'Branch B', 'UTC', 'ACTIVE', true),
  ('b1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000003', 'Unauthorized branch', 'UTC', 'ACTIVE', true);
INSERT INTO public.user_store_roles (store_id, user_id, role, status) VALUES
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'SUB_MANAGER', 'ACTIVE'),
  ('b1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000001', 'PART_TIMER', 'ACTIVE'),
  ('b1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE'),
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE'),
  ('b1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE')
ON CONFLICT (user_id, store_id) DO UPDATE SET status = 'ACTIVE', role = excluded.role;

INSERT INTO public.store_users (id, store_id, user_id, name, role, is_active, is_guest)
SELECT gen_random_uuid(), role.store_id, role.user_id, 'Shared employee', 'PART_TIMER', true, false
FROM public.user_store_roles role
WHERE role.user_id = 'a1000000-0000-4000-8000-000000000002' AND NOT EXISTS (
  SELECT 1 FROM public.store_users member WHERE member.store_id = role.store_id AND member.user_id = role.user_id AND member.is_active
);
INSERT INTO public.store_users (id, store_id, user_id, name, role, is_active, is_guest) VALUES
  ('c1000000-0000-4000-8000-000000000011', 'b1000000-0000-4000-8000-000000000001', NULL, 'Same-name guest', 'PART_TIMER', true, true),
  ('c1000000-0000-4000-8000-000000000012', 'b1000000-0000-4000-8000-000000000002', NULL, 'Same-name guest', 'PART_TIMER', true, true);
INSERT INTO public.work_items (id, store_id, name, start_min, end_min, unpaid_break_min) VALUES
  ('d1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'Cross-store AM', 540, 780, 30),
  ('d1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002', 'Cross-store PM', 840, 1080, 30);

DO $$
DECLARE
  workday date := (now() AT TIME ZONE 'UTC')::date - 1;
  account uuid := 'a1000000-0000-4000-8000-000000000002';
  manager uuid := 'a1000000-0000-4000-8000-000000000001';
  a uuid := 'b1000000-0000-4000-8000-000000000001';
  b uuid := 'b1000000-0000-4000-8000-000000000002';
  c uuid := 'b1000000-0000-4000-8000-000000000003';
  member_a uuid;
  member_b uuid;
  member_c uuid;
BEGIN
  SELECT id INTO STRICT member_a FROM public.store_users WHERE store_id = a AND user_id = account AND is_active;
  SELECT id INTO STRICT member_b FROM public.store_users WHERE store_id = b AND user_id = account AND is_active;
  SELECT id INTO STRICT member_c FROM public.store_users WHERE store_id = c AND user_id = account AND is_active;
  INSERT INTO public.schedule_assignments (id, store_id, user_id, work_item_id, date, start_time, end_time, status, created_by) VALUES
    ('e1000000-0000-4000-8000-000000000001', a, member_a, 'd1000000-0000-4000-8000-000000000001', workday, '09:00', '13:00', 'ASSIGNED', manager),
    ('e1000000-0000-4000-8000-000000000002', b, member_b, 'd1000000-0000-4000-8000-000000000002', workday, '14:00', '18:00', 'ASSIGNED', manager),
    ('e1000000-0000-4000-8000-000000000003', a, member_a, 'd1000000-0000-4000-8000-000000000001', workday, '19:00', '21:00', 'ASSIGNED', manager),
    ('e1000000-0000-4000-8000-000000000011', a, 'c1000000-0000-4000-8000-000000000011', 'd1000000-0000-4000-8000-000000000001', workday, '09:00', '13:00', 'ASSIGNED', manager),
    ('e1000000-0000-4000-8000-000000000012', b, 'c1000000-0000-4000-8000-000000000012', 'd1000000-0000-4000-8000-000000000002', workday, '14:00', '18:00', 'ASSIGNED', manager);
  INSERT INTO public.attendance_records (id, store_id, member_id, account_id, member_name, assignment_id, work_date, planned_start, planned_end, planned_break_seconds, clock_in_at, clock_out_at, break_seconds) VALUES
    ('f1000000-0000-4000-8000-000000000001', a, member_a, account, 'Shared employee', 'e1000000-0000-4000-8000-000000000001', workday, (workday + time '09:00') AT TIME ZONE 'UTC', (workday + time '13:00') AT TIME ZONE 'UTC', 1800, (workday + time '09:00') AT TIME ZONE 'UTC', (workday + time '13:00') AT TIME ZONE 'UTC', 1800),
    ('f1000000-0000-4000-8000-000000000002', b, member_b, account, 'Shared employee', 'e1000000-0000-4000-8000-000000000002', workday, (workday + time '14:00') AT TIME ZONE 'UTC', (workday + time '18:00') AT TIME ZONE 'UTC', 1800, (workday + time '14:00') AT TIME ZONE 'UTC', (workday + time '18:30') AT TIME ZONE 'UTC', 1800),
    ('f1000000-0000-4000-8000-000000000003', b, member_b, account, 'Shared employee', NULL, workday, NULL, NULL, 0, (workday + time '19:00') AT TIME ZONE 'UTC', (workday + time '21:00') AT TIME ZONE 'UTC', 0),
    ('f1000000-0000-4000-8000-000000000004', c, member_c, account, 'Shared employee', NULL, workday, NULL, NULL, 0, (workday + time '22:00') AT TIME ZONE 'UTC', (workday + time '23:00') AT TIME ZONE 'UTC', 0);
  INSERT INTO public.attendance_correction_requests(attendance_id, requested_by, proposed_values, reason)
    VALUES ('f1000000-0000-4000-8000-000000000001', account, '{}'::jsonb, 'Private reason excluded from analytics');
  -- The recorded snapshot must remain the comparison basis after a schedule change.
  UPDATE public.schedule_assignments SET end_time = '12:00' WHERE id = 'e1000000-0000-4000-8000-000000000001';
END;
$$;

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  workday date := (now() AT TIME ZONE 'UTC')::date - 1;
  result jsonb;
  rows jsonb;
  account_rows jsonb;
  guest_keys integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
  result := public.attendance_analytics(workday, workday);
  rows := result->'rows';
  ASSERT jsonb_array_length(result->'stores') = 2;
  ASSERT jsonb_array_length(rows) = 6;
  ASSERT NOT EXISTS (SELECT 1 FROM jsonb_array_elements(rows) AS row WHERE row->>'store_id' = 'b1000000-0000-4000-8000-000000000003');
  SELECT jsonb_agg(row) INTO account_rows FROM jsonb_array_elements(rows) AS row WHERE row->>'identity_key' = 'account:a1000000-0000-4000-8000-000000000002';
  ASSERT jsonb_array_length(account_rows) = 4;
  ASSERT EXISTS (SELECT 1 FROM jsonb_array_elements(account_rows) AS row WHERE row->>'id' IS NULL AND row->>'store_id' = 'b1000000-0000-4000-8000-000000000001');
  ASSERT EXISTS (SELECT 1 FROM jsonb_array_elements(account_rows) AS row WHERE row->>'assignment_id' IS NULL AND row->>'store_id' = 'b1000000-0000-4000-8000-000000000002');
  ASSERT EXISTS (SELECT 1 FROM jsonb_array_elements(account_rows) AS row WHERE row->>'id' = 'f1000000-0000-4000-8000-000000000001' AND (row->>'planned_end')::timestamptz = (workday + time '13:00') AT TIME ZONE 'UTC' AND (row->>'request')::boolean);
  ASSERT NOT EXISTS (SELECT 1 FROM jsonb_array_elements(rows) AS row WHERE row ? 'history' OR jsonb_typeof(row->'request') <> 'boolean');
  SELECT count(DISTINCT row->>'identity_key') INTO guest_keys FROM jsonb_array_elements(rows) AS row WHERE NOT (row->>'account_linked')::boolean;
  ASSERT guest_keys = 2;

  result := public.attendance_analytics(workday, workday, 'b1000000-0000-4000-8000-000000000002');
  ASSERT jsonb_array_length(result->'rows') = 3;
  ASSERT jsonb_array_length(result->'stores') = 2;
  BEGIN
    PERFORM public.attendance_analytics(workday, workday, 'b1000000-0000-4000-8000-000000000003');
    RAISE EXCEPTION 'unauthorized branch accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.attendance_analytics(workday - 32, workday);
    RAISE EXCEPTION 'invalid report range accepted';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'invalid_range'; END;
  PERFORM set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000002', true);
  BEGIN
    PERFORM public.attendance_analytics(workday, workday);
    RAISE EXCEPTION 'employee-only analytics access accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END;
$$;

RESET ROLE;
UPDATE public.user_store_roles SET temporary_end_date = (now() AT TIME ZONE 'UTC')::date - 1
WHERE store_id = 'b1000000-0000-4000-8000-000000000002' AND user_id = 'a1000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
DO $$
DECLARE result jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
  result := public.attendance_analytics((now() AT TIME ZONE 'UTC')::date - 1, (now() AT TIME ZONE 'UTC')::date - 1);
  ASSERT jsonb_array_length(result->'stores') = 1;
  ASSERT NOT EXISTS (SELECT 1 FROM jsonb_array_elements(result->'rows') AS row WHERE row->>'store_id' <> 'b1000000-0000-4000-8000-000000000001');
END;
$$;
RESET ROLE;
DELETE FROM public.store_users WHERE store_id = 'b1000000-0000-4000-8000-000000000001'
  AND user_id = 'a1000000-0000-4000-8000-000000000002';
SET LOCAL ROLE authenticated;
DO $$
DECLARE result jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
  result := public.attendance_analytics((now() AT TIME ZONE 'UTC')::date - 1, (now() AT TIME ZONE 'UTC')::date - 1);
  ASSERT EXISTS (SELECT 1 FROM jsonb_array_elements(result->'rows') AS row
    WHERE row->>'id' = 'f1000000-0000-4000-8000-000000000001'
      AND row->>'identity_key' = 'account:a1000000-0000-4000-8000-000000000002');
END;
$$;
RESET ROLE;
ROLLBACK;
