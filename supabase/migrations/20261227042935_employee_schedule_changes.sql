CREATE TABLE public.employee_schedule_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  assignment_id uuid NOT NULL,
  work_date date NOT NULL,
  previous_start time NOT NULL,
  previous_end time NOT NULL,
  new_start time NOT NULL,
  new_end time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  read_at timestamptz
);

CREATE INDEX employee_schedule_changes_inbox_idx
  ON public.employee_schedule_changes (account_id, (read_at IS NULL) DESC, created_at DESC, id DESC);
CREATE INDEX employee_schedule_changes_assignment_idx
  ON public.employee_schedule_changes (account_id, assignment_id);
ALTER TABLE public.employee_schedule_changes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.employee_schedule_changes FROM PUBLIC, anon, authenticated;

-- Resolve both current membership UUIDs and legacy account UUIDs. If a shift
-- is transferred to someone else, its previous hours are not sent to them.
CREATE FUNCTION public.record_employee_schedule_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.employee_schedule_changes (
    account_id, store_id, assignment_id, work_date,
    previous_start, previous_end, new_start, new_end
  )
  SELECT member.user_id, NEW.store_id, NEW.id, NEW.date,
    OLD.start_time, OLD.end_time, NEW.start_time, NEW.end_time
  FROM public.store_users member
  WHERE member.store_id = NEW.store_id
    AND member.is_active AND NOT member.is_guest AND member.user_id IS NOT NULL
    AND NEW.user_id IN (member.id, member.user_id)
    AND OLD.user_id IN (member.id, member.user_id)
  ORDER BY (member.id = NEW.user_id) DESC, member.id
  LIMIT 1;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_employee_schedule_change() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER record_employee_schedule_change
AFTER UPDATE ON public.schedule_assignments
FOR EACH ROW
WHEN (
  OLD.status = 'CONFIRMED' AND NEW.status = 'CONFIRMED'
  AND OLD.store_id = NEW.store_id
  AND (
    OLD.start_time IS DISTINCT FROM NEW.start_time OR
    (OLD.end_time - time '00:00' + CASE WHEN OLD.end_time <= OLD.start_time THEN interval '1 day' ELSE interval '0' END)
    IS DISTINCT FROM
    (NEW.end_time - time '00:00' + CASE WHEN NEW.end_time <= NEW.start_time THEN interval '1 day' ELSE interval '0' END)
  )
)
EXECUTE FUNCTION public.record_employee_schedule_change();

CREATE FUNCTION public.employee_schedule_memberships()
RETURNS TABLE (store_id uuid, store_name text, timezone text, member_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id, s.name, s.timezone, member.id
  FROM public.store_users member
  JOIN public.stores s ON s.id = member.store_id AND s.is_active AND s.status = 'ACTIVE'
  WHERE member.user_id = auth.uid() AND member.is_active AND NOT member.is_guest
    AND (
      s.owner_id = member.user_id OR EXISTS (
        SELECT 1
        FROM public.user_store_roles role
        WHERE role.store_id = s.id AND role.user_id = member.user_id
          AND role.status = 'ACTIVE' AND role.deleted_at IS NULL
          AND (role.temporary_start_date IS NULL OR role.temporary_start_date <= (now() AT TIME ZONE s.timezone)::date)
          AND (role.temporary_end_date IS NULL OR role.temporary_end_date >= (now() AT TIME ZONE s.timezone)::date)
      )
    );
$$;
REVOKE ALL ON FUNCTION public.employee_schedule_memberships() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.employee_schedule_overview(p_date date)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_start date;
  v_end date;
  v_now timestamptz := now();
  v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF p_date IS NULL OR NOT isfinite(p_date) THEN RAISE EXCEPTION 'invalid_date' USING ERRCODE = '22023'; END IF;
  v_start := p_date - (extract(isodow FROM p_date)::int - 1);
  v_end := v_start + 6;

  WITH memberships AS (
    SELECT * FROM public.employee_schedule_memberships()
  ), shifts AS NOT MATERIALIZED (
    SELECT a.id, a.store_id, m.store_name, m.timezone, a.date, w.name AS work_item_name,
      a.start_time, a.end_time, a.status,
      (a.date + a.start_time) AT TIME ZONE m.timezone AS starts_at,
      (a.date + a.end_time + CASE WHEN a.end_time <= a.start_time THEN interval '1 day' ELSE interval '0' END)
        AT TIME ZONE m.timezone AS ends_at,
      coalesce(w.unpaid_break_min, 0) * 60 AS planned_break_seconds
    FROM memberships m
    JOIN public.schedule_assignments a ON a.store_id = m.store_id
      AND a.user_id IN (m.member_id, v_user) AND a.status IN ('ASSIGNED', 'CONFIRMED')
    JOIN public.work_items w ON w.id = a.work_item_id AND w.store_id = m.store_id
  ), weekly AS (
    SELECT s.id, s.store_id, s.store_name, s.date, s.work_item_name,
      s.start_time, s.end_time, s.status, s.starts_at,
      greatest(0, floor(extract(epoch FROM s.ends_at - s.starts_at)) - s.planned_break_seconds) AS planned_seconds,
      EXISTS (
        SELECT 1 FROM public.employee_schedule_changes change
        WHERE change.account_id = v_user AND change.assignment_id = s.id
      ) AS time_changed
    FROM shifts s
    WHERE s.date BETWEEN v_start AND v_end
  ), worked AS (
    SELECT coalesce(sum(greatest(0, floor(extract(epoch FROM
      (least(coalesce(r.clock_out_at, rest.start_at, v_now), v_now) - r.clock_in_at)
    )) - r.break_seconds)), 0) AS seconds
    FROM memberships m
    JOIN public.attendance_records r ON r.store_id = m.store_id
      AND (r.account_id = v_user OR (r.account_id IS NULL AND r.member_id = m.member_id))
    LEFT JOIN public.attendance_breaks rest ON rest.attendance_id = r.id AND rest.end_at IS NULL
    WHERE r.work_date BETWEEN v_start AND v_end AND r.clock_in_at <= v_now
  ), notices AS (
    SELECT c.id, c.assignment_id, c.work_date, m.store_name, c.created_at, c.read_at,
      c.previous_start, c.previous_end, c.new_start, c.new_end,
      EXISTS (SELECT 1 FROM shifts s WHERE s.id = c.assignment_id) AS can_open
    FROM public.employee_schedule_changes c
    JOIN memberships m ON m.store_id = c.store_id
    WHERE c.account_id = v_user
    ORDER BY (c.read_at IS NULL) DESC, c.created_at DESC, c.id DESC
    LIMIT 20
  )
  SELECT jsonb_build_object(
    'week_start', v_start, 'week_end', v_end,
    'planned_seconds', (SELECT coalesce(sum(w.planned_seconds), 0) FROM weekly w),
    'actual_seconds', (SELECT seconds FROM worked),
    'shifts', (SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY w.date, w.start_time, w.store_name, w.id), '[]'::jsonb) FROM weekly w),
    'next_shift', (SELECT to_jsonb(s) - 'timezone' FROM shifts s
      WHERE s.date >= (v_now AT TIME ZONE s.timezone)::date AND s.starts_at > v_now
      ORDER BY s.starts_at, s.id LIMIT 1),
    'changes', (SELECT coalesce(jsonb_agg(to_jsonb(n) ORDER BY (n.read_at IS NULL) DESC, n.created_at DESC, n.id DESC), '[]'::jsonb) FROM notices n)
  ) INTO v_result;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.employee_schedule_overview(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.employee_schedule_overview(date) TO authenticated;

CREATE FUNCTION public.employee_schedule_mark_read(p_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  WITH updated AS (
    UPDATE public.employee_schedule_changes change
    SET read_at = coalesce(change.read_at, now())
    WHERE change.id = p_id AND change.account_id = auth.uid()
      AND EXISTS (SELECT 1 FROM public.employee_schedule_memberships() m WHERE m.store_id = change.store_id)
    RETURNING change.id
  )
  SELECT EXISTS (SELECT 1 FROM updated);
$$;
REVOKE ALL ON FUNCTION public.employee_schedule_mark_read(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.employee_schedule_mark_read(uuid) TO authenticated;
