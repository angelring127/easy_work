-- Run only in a disposable migrated database. All fixtures are rolled back.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'attendance-owner@example.invalid'),
  ('a0000000-0000-4000-8000-000000000002', 'attendance-worker@example.invalid'),
  ('a0000000-0000-4000-8000-000000000003', 'attendance-other@example.invalid');
INSERT INTO public.stores (id, owner_id, name, timezone, status, is_active) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Attendance test', 'UTC', 'ACTIVE', true),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 'Other store', 'UTC', 'ACTIVE', true);
INSERT INTO public.user_store_roles (store_id, user_id, role, status) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE'),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'PART_TIMER', 'ACTIVE')
ON CONFLICT (user_id, store_id) DO UPDATE SET status = 'ACTIVE', role = 'PART_TIMER';
-- Role-sync triggers may create these memberships in the full migration history.
INSERT INTO public.store_users (id, store_id, user_id, name, role, is_active, is_guest)
SELECT 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'Employee', 'PART_TIMER', true, false
WHERE NOT EXISTS (SELECT 1 FROM public.store_users WHERE store_id = 'b0000000-0000-4000-8000-000000000001' AND user_id = 'a0000000-0000-4000-8000-000000000002' AND is_active);
INSERT INTO public.store_users (id, store_id, user_id, name, role, is_active, is_guest)
SELECT 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'Employee', 'PART_TIMER', true, false
WHERE NOT EXISTS (SELECT 1 FROM public.store_users WHERE store_id = 'b0000000-0000-4000-8000-000000000002' AND user_id = 'a0000000-0000-4000-8000-000000000002' AND is_active);
INSERT INTO public.work_items (id, store_id, name, start_min, end_min, unpaid_break_min) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Attendance AM', 540, 1020, 30);
INSERT INTO public.schedule_assignments (id, store_id, user_id, work_item_id, date, start_time, end_time, status, created_by)
SELECT 'e0000000-0000-4000-8000-000000000001', store_id, id, 'd0000000-0000-4000-8000-000000000001', (now() AT TIME ZONE 'UTC')::date, '09:00', '17:00', 'ASSIGNED', 'a0000000-0000-4000-8000-000000000001'
FROM public.store_users WHERE store_id = 'b0000000-0000-4000-8000-000000000001' AND user_id = 'a0000000-0000-4000-8000-000000000002' AND is_active;
INSERT INTO public.schedule_assignments (id, store_id, user_id, work_item_id, date, start_time, end_time, status, created_by)
SELECT 'e0000000-0000-4000-8000-000000000002', store_id, id, 'd0000000-0000-4000-8000-000000000001', (now() AT TIME ZONE 'UTC')::date - 2, '22:00', '06:00', 'ASSIGNED', 'a0000000-0000-4000-8000-000000000001'
FROM public.store_users WHERE store_id = 'b0000000-0000-4000-8000-000000000001' AND user_id = 'a0000000-0000-4000-8000-000000000002' AND is_active;

SET LOCAL ROLE authenticated;

DO $$
DECLARE
  store_one uuid := 'b0000000-0000-4000-8000-000000000001';
  store_two uuid := 'b0000000-0000-4000-8000-000000000002';
  employee uuid := 'a0000000-0000-4000-8000-000000000002';
  owner uuid := 'a0000000-0000-4000-8000-000000000001';
  assignment uuid := 'e0000000-0000-4000-8000-000000000001';
  overnight_assignment uuid := 'e0000000-0000-4000-8000-000000000002';
  operation uuid := gen_random_uuid();
  record_id uuid;
  correction_record uuid;
  result jsonb;
  row_data jsonb;
  original_start timestamptz;
  break_start timestamptz;
  corrected_end timestamptz;
  today date := (now() AT TIME ZONE 'UTC')::date;
  base_rest integer;
  rest integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', employee::text, true);
  ASSERT NOT has_table_privilege('authenticated', 'public.attendance_records', 'INSERT');
  ASSERT NOT has_table_privilege('authenticated', 'public.attendance_events', 'UPDATE');
  ASSERT NOT has_function_privilege('authenticated', 'public.attendance_snapshot(uuid)', 'EXECUTE');
  result := public.attendance_overview(store_one, today);
  ASSERT (result->>'is_manager')::boolean = false;
  ASSERT jsonb_array_length(result->'rows') = 1;
  ASSERT (result->'rows'->0->>'planned_break_seconds')::integer = 1800;

  record_id := public.attendance_mutate(store_one, jsonb_build_object('action','clock_in','operationId',operation,'version',0,'assignmentId',assignment));
  ASSERT public.attendance_mutate(store_one, jsonb_build_object('action','clock_in','operationId',operation,'version',0,'assignmentId',assignment)) = record_id;
  result := public.attendance_overview(store_one, today);
  row_data := result->'rows'->0;
  ASSERT (row_data->>'version')::integer = 1;
  original_start := (row_data->>'clock_in_at')::timestamptz;
  ASSERT row_data->'history'->0->'after_values'->>'clock_in_at' IS NOT NULL;
  BEGIN
    PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','break_start','operationId',gen_random_uuid(),'version',0,'recordId',record_id));
    RAISE EXCEPTION 'stale mutation accepted';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'stale_record'; END;

  BEGIN
    PERFORM public.attendance_mutate(store_two, jsonb_build_object('action','clock_in','operationId',gen_random_uuid(),'version',0));
    RAISE EXCEPTION 'cross-store overlapping work accepted';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'overlap'; END;

  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','break_start','operationId',gen_random_uuid(),'version',1,'recordId',record_id));
  BEGIN
    PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','clock_out','operationId',gen_random_uuid(),'version',2,'recordId',record_id));
    RAISE EXCEPTION 'clock-out during break accepted';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'invalid_state'; END;
  BEGIN
    PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','break_start','operationId',gen_random_uuid(),'version',2,'recordId',record_id));
    RAISE EXCEPTION 'duplicate break accepted';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'invalid_state'; END;
  PERFORM pg_sleep(1.1);
  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','break_end','operationId',gen_random_uuid(),'version',2,'recordId',record_id));
  row_data := public.attendance_overview(store_one, today)->'rows'->0;
  base_rest := (row_data->>'break_seconds')::integer;
  ASSERT base_rest >= 1;
  ASSERT row_data->'breaks'->0->>'original_end_at' IS NOT NULL;
  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','break_start','operationId',gen_random_uuid(),'version',3,'recordId',record_id));
  BEGIN
    PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','adjust','operationId',gen_random_uuid(),'version',4,'recordId',record_id));
    RAISE EXCEPTION 'staff adjustment accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  PERFORM set_config('request.jwt.claim.sub', owner::text, true);
  row_data := public.attendance_overview(store_one, today)->'rows'->0;
  ASSERT jsonb_array_length(row_data->'breaks') = 2;
  break_start := (row_data->'breaks'->1->>'start_at')::timestamptz;
  ASSERT row_data->'breaks'->1->>'end_at' IS NULL;
  PERFORM pg_sleep(1.1);
  corrected_end := clock_timestamp();
  rest := base_rest + floor(extract(epoch FROM corrected_end - break_start))::integer;
  BEGIN
    PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','adjust','operationId',gen_random_uuid(),'version',4,'recordId',record_id,'clockInAt',original_start,'clockOutAt',corrected_end,'breakSeconds',rest,'breakEndAt',corrected_end));
    RAISE EXCEPTION 'adjustment without reason accepted';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'reason_required'; END;
  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','adjust','operationId',gen_random_uuid(),'version',4,'recordId',record_id,'clockInAt',original_start,'clockOutAt',corrected_end,'breakSeconds',rest,'breakEndAt',corrected_end,'reason','Verified break and clock-out'));
  row_data := public.attendance_overview(store_one, today)->'rows'->0;
  ASSERT (row_data->>'break_seconds')::integer = rest;
  ASSERT (row_data->>'clock_out_at')::timestamptz = corrected_end;
  ASSERT (row_data->>'adjusted')::boolean;
  ASSERT row_data->'breaks'->1->>'original_end_at' IS NULL;
  ASSERT (row_data->'breaks'->1->>'end_at')::timestamptz = corrected_end;
  ASSERT EXISTS (SELECT 1 FROM jsonb_array_elements(row_data->'history') AS e WHERE e->>'kind' = 'adjust' AND e->'before_values'->>'clock_out_at' IS NULL AND e->>'reason' = 'Verified break and clock-out');

  -- The owner cannot read the other store's attendance.
  BEGIN
    PERFORM public.attendance_overview(store_two, today);
    RAISE EXCEPTION 'cross-store read accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  PERFORM set_config('request.jwt.claim.sub', employee::text, true);
  row_data := public.attendance_overview(store_one, today - 2)->'rows'->0;
  ASSERT (row_data->>'planned_end')::timestamptz - (row_data->>'planned_start')::timestamptz = interval '8 hours';
  correction_record := public.attendance_mutate(store_one, jsonb_build_object('action','request','operationId',gen_random_uuid(),'version',0,'assignmentId',overnight_assignment,'clockInAt',(today - 2 + time '22:04') AT TIME ZONE 'UTC','clockOutAt',(today - 1 + time '06:08') AT TIME ZONE 'UTC','breakSeconds',1800,'reason','Forgot both punches'));
  row_data := public.attendance_overview(store_one, today - 2)->'rows'->0;
  ASSERT row_data->>'clock_in_at' IS NULL;
  ASSERT row_data->'request'->>'id' IS NOT NULL;
  PERFORM set_config('request.jwt.claim.sub', owner::text, true);
  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','adjust','operationId',gen_random_uuid(),'version',1,'recordId',correction_record,'requestId',row_data->'request'->>'id','clockInAt',(today - 2 + time '22:04') AT TIME ZONE 'UTC','clockOutAt',(today - 1 + time '06:08') AT TIME ZONE 'UTC','breakSeconds',1800,'reason','Confirmed with employee'));
  row_data := public.attendance_overview(store_one, today - 2)->'rows'->0;
  ASSERT row_data->'request' = 'null'::jsonb;
  ASSERT (row_data->>'clock_out_at')::timestamptz - (row_data->>'clock_in_at')::timestamptz = interval '8 hours 4 minutes';
  PERFORM set_config('request.jwt.claim.sub', employee::text, true);
  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','request','operationId',gen_random_uuid(),'version',2,'recordId',correction_record,'clockInAt',(today - 2 + time '22:00') AT TIME ZONE 'UTC','clockOutAt',(today - 1 + time '06:08') AT TIME ZONE 'UTC','breakSeconds',1800,'reason','Second request'));
  row_data := public.attendance_overview(store_one, today - 2)->'rows'->0;
  PERFORM set_config('request.jwt.claim.sub', owner::text, true);
  PERFORM public.attendance_mutate(store_one, jsonb_build_object('action','reject','operationId',gen_random_uuid(),'version',3,'recordId',correction_record,'requestId',row_data->'request'->>'id','reason','Original confirmed time retained'));
  row_data := public.attendance_overview(store_one, today - 2)->'rows'->0;
  ASSERT row_data->'request' = 'null'::jsonb;
  ASSERT (row_data->>'clock_in_at')::timestamptz = (today - 2 + time '22:04') AT TIME ZONE 'UTC';
END;
$$;

RESET ROLE;
UPDATE public.user_store_roles SET status = 'INACTIVE' WHERE store_id = 'b0000000-0000-4000-8000-000000000001' AND user_id = 'a0000000-0000-4000-8000-000000000002';
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000002', true);
  BEGIN
    PERFORM public.attendance_overview('b0000000-0000-4000-8000-000000000001');
    RAISE EXCEPTION 'revoked employee access accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END;
$$;
RESET ROLE;
ROLLBACK;
