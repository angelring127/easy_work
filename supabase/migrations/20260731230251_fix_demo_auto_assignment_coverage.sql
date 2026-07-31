CREATE OR REPLACE FUNCTION public.reset_demo_account(p_owner_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  demo_store_id UUID := gen_random_uuid();
  owner_member_id UUID;
  maya_id UUID := gen_random_uuid();
  liam_id UUID := gen_random_uuid();
  hana_id UUID := gen_random_uuid();
  noah_id UUID := gen_random_uuid();
  sofia_id UUID := gen_random_uuid();
  alex_id UUID := gen_random_uuid();
  lead_role_id UUID := gen_random_uuid();
  barista_role_id UUID := gen_random_uuid();
  kitchen_role_id UUID := gen_random_uuid();
  cashier_role_id UUID := gen_random_uuid();
  opening_item_id UUID := gen_random_uuid();
  day_item_id UUID := gen_random_uuid();
  evening_item_id UUID := gen_random_uuid();
  closing_item_id UUID := gen_random_uuid();
  weekday_pattern_id UUID := gen_random_uuid();
  weekend_pattern_id UUID := gen_random_uuid();
  weekday_open_id UUID := gen_random_uuid();
  weekday_day_id UUID := gen_random_uuid();
  weekday_close_id UUID := gen_random_uuid();
  weekend_day_id UUID := gen_random_uuid();
  monday_date DATE := CURRENT_DATE - (EXTRACT(ISODOW FROM CURRENT_DATE)::INT - 1);
BEGIN
  IF p_owner_id IS NULL THEN
    RAISE EXCEPTION 'Demo owner is required';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_owner_id::TEXT, 0)
  );

  DELETE FROM public.stores WHERE owner_id = p_owner_id;

  INSERT INTO public.stores (
    id,
    name,
    description,
    address,
    phone,
    owner_id,
    timezone,
    status,
    schedule_unit,
    currency_unit,
    max_hours_per_day,
    max_hours_per_week,
    max_consecutive_days,
    max_hours_per_month,
    max_morning_staff,
    max_afternoon_staff
  ) VALUES (
    demo_store_id,
    'NARU Cafe Demo - Granville',
    'A fully populated sample branch for exploring Workeasy.',
    '1234 Demo Street, Vancouver, BC',
    '+1 604 555 0123',
    p_owner_id,
    'America/Vancouver',
    'ACTIVE',
    'week',
    'CAD',
    8,
    40,
    6,
    160,
    5,
    5
  );

  SELECT id INTO owner_member_id
  FROM public.store_users
  WHERE store_id = demo_store_id
    AND user_id = p_owner_id
    AND is_active = TRUE;

  UPDATE public.store_users
  SET
    name = 'Demo Manager',
    metadata = '{"desired_weekly_hours":40,"desired_daily_hours":8}'::JSONB
  WHERE id = owner_member_id;

  INSERT INTO public.store_users (
    id, store_id, user_id, role, granted_by, is_active, name, is_guest, metadata
  ) VALUES
    (maya_id, demo_store_id, NULL, 'SUB_MANAGER', p_owner_id, TRUE,
      'Maya Chen', TRUE, '{"desired_weekly_hours":32,"desired_daily_hours":8}'::JSONB),
    (liam_id, demo_store_id, NULL, 'PART_TIMER', p_owner_id, TRUE,
      'Liam Park', TRUE, '{"desired_weekly_hours":24,"desired_daily_hours":6}'::JSONB),
    (hana_id, demo_store_id, NULL, 'PART_TIMER', p_owner_id, TRUE,
      'Hana Sato', TRUE, '{"desired_weekly_hours":20,"desired_daily_hours":5}'::JSONB),
    (noah_id, demo_store_id, NULL, 'PART_TIMER', p_owner_id, TRUE,
      'Noah Kim', TRUE, '{"desired_weekly_hours":24,"desired_daily_hours":6}'::JSONB),
    (sofia_id, demo_store_id, NULL, 'PART_TIMER', p_owner_id, TRUE,
      'Sofia Martinez', TRUE, '{"desired_weekly_hours":18,"desired_daily_hours":6}'::JSONB),
    (alex_id, demo_store_id, NULL, 'PART_TIMER', p_owner_id, TRUE,
      'Alex Johnson', TRUE, '{"desired_weekly_hours":16,"desired_daily_hours":4}'::JSONB);

  INSERT INTO public.store_business_hours (store_id, weekday, open_min, close_min)
  VALUES
    (demo_store_id, 0, 540, 1200),
    (demo_store_id, 1, 480, 1260),
    (demo_store_id, 2, 480, 1260),
    (demo_store_id, 3, 480, 1260),
    (demo_store_id, 4, 480, 1260),
    (demo_store_id, 5, 480, 1260),
    (demo_store_id, 6, 540, 1200);

  INSERT INTO public.store_job_roles (id, store_id, name, code, description)
  VALUES
    (lead_role_id, demo_store_id, 'Shift Lead', 'LEAD', 'Leads the shift and closing checks.'),
    (barista_role_id, demo_store_id, 'Barista', 'BARISTA', 'Prepares espresso and brewed drinks.'),
    (kitchen_role_id, demo_store_id, 'Kitchen', 'KITCHEN', 'Prepares food and manages prep.'),
    (cashier_role_id, demo_store_id, 'Cashier', 'CASHIER', 'Runs the till and guest handoff.');

  INSERT INTO public.user_store_job_roles (store_id, user_id, job_role_id)
  VALUES
    (demo_store_id, owner_member_id, lead_role_id),
    (demo_store_id, owner_member_id, barista_role_id),
    (demo_store_id, maya_id, lead_role_id),
    (demo_store_id, maya_id, barista_role_id),
    (demo_store_id, liam_id, barista_role_id),
    (demo_store_id, liam_id, cashier_role_id),
    (demo_store_id, hana_id, barista_role_id),
    (demo_store_id, hana_id, cashier_role_id),
    (demo_store_id, noah_id, kitchen_role_id),
    (demo_store_id, sofia_id, lead_role_id),
    (demo_store_id, sofia_id, kitchen_role_id),
    (demo_store_id, sofia_id, cashier_role_id),
    (demo_store_id, alex_id, cashier_role_id);

  INSERT INTO public.work_items (
    id, store_id, name, start_min, end_min, unpaid_break_min, max_headcount, role_hint
  ) VALUES
    (opening_item_id, demo_store_id, 'Opening', 480, 780, 30, 3, 'Barista'),
    (day_item_id, demo_store_id, 'Day', 600, 960, 30, 4, 'Barista'),
    (evening_item_id, demo_store_id, 'Evening', 900, 1260, 30, 4, 'Kitchen'),
    (closing_item_id, demo_store_id, 'Closing', 1020, 1260, 0, 3, 'Shift Lead');

  INSERT INTO public.work_item_required_roles (work_item_id, job_role_id, min_count)
  VALUES
    (opening_item_id, barista_role_id, 1),
    (day_item_id, barista_role_id, 1),
    (day_item_id, cashier_role_id, 1),
    (evening_item_id, kitchen_role_id, 1),
    (closing_item_id, lead_role_id, 1);

  INSERT INTO public.break_rules (store_id, threshold_hours, break_min, paid, max_monthly_hours)
  VALUES (demo_store_id, 5, 30, FALSE, 160);

  INSERT INTO public.user_difficult_weekdays (
    store_id, user_id, weekday, is_preferred, created_by
  ) VALUES
    (demo_store_id, liam_id, 2, TRUE, p_owner_id),
    (demo_store_id, hana_id, 5, TRUE, p_owner_id),
    (demo_store_id, noah_id, 1, TRUE, p_owner_id),
    (demo_store_id, sofia_id, 4, TRUE, p_owner_id),
    (demo_store_id, alex_id, 3, TRUE, p_owner_id);

  INSERT INTO public.user_availability (
    store_id, user_id, date, reason, created_by, has_time_restriction, start_time, end_time
  ) VALUES
    (demo_store_id, hana_id, monday_date + 8, 'Class', p_owner_id, TRUE, '15:00', '21:00'),
    (demo_store_id, alex_id, monday_date + 10, 'Appointment', p_owner_id, FALSE, NULL, NULL);

  INSERT INTO public.store_auto_schedule_condition_priorities (
    store_id, condition_key, priority_rank, weight
  ) VALUES
    (demo_store_id, 'desired_weekly_hours', 1, 30),
    (demo_store_id, 'day_off_preference', 2, 20),
    (demo_store_id, 'preferred_weekday', 3, 10);

  INSERT INTO public.store_auto_schedule_user_priorities (store_id, user_id, priority_rank)
  VALUES
    (demo_store_id, maya_id, 1),
    (demo_store_id, liam_id, 2),
    (demo_store_id, hana_id, 3),
    (demo_store_id, noah_id, 4),
    (demo_store_id, sofia_id, 5),
    (demo_store_id, alex_id, 6),
    (demo_store_id, owner_member_id, 7);

  INSERT INTO public.store_auto_schedule_operating_patterns (
    id, store_id, name, is_active, sort_order
  ) VALUES
    (weekday_pattern_id, demo_store_id, 'Weekday service', TRUE, 1),
    (weekend_pattern_id, demo_store_id, 'Weekend service', TRUE, 2);

  INSERT INTO public.store_auto_schedule_pattern_weekdays (store_id, pattern_id, weekday)
  VALUES
    (demo_store_id, weekday_pattern_id, 1),
    (demo_store_id, weekday_pattern_id, 2),
    (demo_store_id, weekday_pattern_id, 3),
    (demo_store_id, weekday_pattern_id, 4),
    (demo_store_id, weekday_pattern_id, 5),
    (demo_store_id, weekend_pattern_id, 0),
    (demo_store_id, weekend_pattern_id, 6);

  INSERT INTO public.store_auto_schedule_pattern_segments (
    id, store_id, pattern_id, name, start_min, end_min, min_headcount, sort_order
  ) VALUES
    (weekday_open_id, demo_store_id, weekday_pattern_id, 'Open', 480, 660, 1, 1),
    (weekday_day_id, demo_store_id, weekday_pattern_id, 'Day', 660, 960, 2, 2),
    (weekday_close_id, demo_store_id, weekday_pattern_id, 'Close', 1020, 1260, 1, 3),
    (weekend_day_id, demo_store_id, weekend_pattern_id, 'Weekend', 600, 960, 2, 1);

  INSERT INTO public.store_auto_schedule_segment_roles (store_id, segment_id, job_role_id)
  VALUES
    (demo_store_id, weekday_open_id, barista_role_id),
    (demo_store_id, weekday_day_id, barista_role_id),
    (demo_store_id, weekday_day_id, cashier_role_id),
    (demo_store_id, weekday_close_id, lead_role_id),
    (demo_store_id, weekend_day_id, barista_role_id),
    (demo_store_id, weekend_day_id, kitchen_role_id);

  INSERT INTO public.schedule_assignments (
    store_id, user_id, work_item_id, date, start_time, end_time, status, notes, created_by
  ) VALUES
    (demo_store_id, maya_id, opening_item_id, monday_date, '08:00', '13:00', 'CONFIRMED', NULL, p_owner_id),
    (demo_store_id, liam_id, day_item_id, monday_date, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, noah_id, evening_item_id, monday_date, '15:00', '21:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, maya_id, opening_item_id, monday_date + 1, '08:00', '13:00', 'CONFIRMED', NULL, p_owner_id),
    (demo_store_id, hana_id, day_item_id, monday_date + 1, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, sofia_id, evening_item_id, monday_date + 1, '15:00', '21:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, liam_id, opening_item_id, monday_date + 2, '08:00', '13:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, alex_id, day_item_id, monday_date + 2, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, maya_id, closing_item_id, monday_date + 2, '17:00', '21:00', 'CONFIRMED', NULL, p_owner_id),
    (demo_store_id, maya_id, opening_item_id, monday_date + 3, '08:00', '13:00', 'CONFIRMED', NULL, p_owner_id),
    (demo_store_id, hana_id, day_item_id, monday_date + 3, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, noah_id, evening_item_id, monday_date + 3, '15:00', '21:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, liam_id, opening_item_id, monday_date + 4, '08:00', '13:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, alex_id, day_item_id, monday_date + 4, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, maya_id, closing_item_id, monday_date + 4, '17:00', '21:00', 'CONFIRMED', NULL, p_owner_id),
    (demo_store_id, hana_id, day_item_id, monday_date + 5, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, noah_id, evening_item_id, monday_date + 5, '15:00', '20:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, sofia_id, day_item_id, monday_date + 6, '10:00', '16:00', 'ASSIGNED', NULL, p_owner_id),
    (demo_store_id, alex_id, evening_item_id, monday_date + 6, '15:00', '20:00', 'ASSIGNED', NULL, p_owner_id);

  RETURN demo_store_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reset_demo_account(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reset_demo_account(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.reset_demo_account(UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.reset_demo_account(UUID) TO service_role;
