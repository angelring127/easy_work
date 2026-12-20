-- Attendance is mutated only through authenticated, transactional RPCs.
-- Each RPC increments the record version and appends a time-stamped event in
-- the same transaction; the event history provides the record update times.
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  -- Snapshot identities survive assignment and member deletion.
  member_id uuid NOT NULL,
  account_id uuid,
  member_name text,
  assignment_id uuid UNIQUE,
  work_date date NOT NULL,
  planned_start timestamptz,
  planned_end timestamptz,
  planned_break_seconds integer NOT NULL DEFAULT 0 CHECK (planned_break_seconds >= 0),
  clock_in_at timestamptz,
  clock_out_at timestamptz,
  break_seconds integer NOT NULL DEFAULT 0 CHECK (break_seconds >= 0),
  adjusted boolean NOT NULL DEFAULT false,
  reviewed boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (clock_out_at IS NULL OR (clock_in_at IS NOT NULL AND clock_out_at > clock_in_at)),
  CHECK (clock_out_at IS NULL OR break_seconds <= extract(epoch FROM clock_out_at - clock_in_at))
);

CREATE INDEX IF NOT EXISTS attendance_store_date_idx ON public.attendance_records(store_id, work_date);
CREATE INDEX IF NOT EXISTS attendance_account_idx ON public.attendance_records(account_id, clock_in_at);
CREATE INDEX IF NOT EXISTS attendance_member_idx ON public.attendance_records(member_id, clock_in_at);
CREATE UNIQUE INDEX IF NOT EXISTS attendance_one_open_member ON public.attendance_records(member_id)
  WHERE clock_in_at IS NOT NULL AND clock_out_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS attendance_one_open_account ON public.attendance_records(account_id)
  WHERE account_id IS NOT NULL AND clock_in_at IS NOT NULL AND clock_out_at IS NULL;

CREATE TABLE IF NOT EXISTS public.attendance_breaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  start_at timestamptz NOT NULL,
  end_at timestamptz,
  original_end_at timestamptz,
  CHECK (end_at IS NULL OR end_at > start_at),
  CHECK (original_end_at IS NULL OR original_end_at > start_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS attendance_one_open_break ON public.attendance_breaks(attendance_id) WHERE end_at IS NULL;

CREATE TABLE IF NOT EXISTS public.attendance_correction_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  proposed_values jsonb NOT NULL,
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  resolved_by uuid,
  resolved_at timestamptz,
  resolution_reason text
);
CREATE UNIQUE INDEX IF NOT EXISTS attendance_one_pending_request ON public.attendance_correction_requests(attendance_id) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS public.attendance_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  operation_id uuid NOT NULL UNIQUE,
  actor_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('clock_in', 'clock_out', 'break_start', 'break_end', 'adjust', 'request', 'reject')),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  before_values jsonb NOT NULL,
  after_values jsonb NOT NULL,
  reason text,
  correction_request_id uuid REFERENCES public.attendance_correction_requests(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS attendance_events_record_idx ON public.attendance_events(attendance_id, recorded_at DESC);

ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_breaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_correction_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.attendance_records, public.attendance_breaks, public.attendance_correction_requests, public.attendance_events FROM PUBLIC, anon, authenticated;

-- Role checks are made against database-owned store roles, never auth metadata.
CREATE OR REPLACE FUNCTION public.attendance_access(p_store uuid)
RETURNS TABLE (timezone text, is_manager boolean, member_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_owner uuid;
  v_role text;
  v_timezone text;
  v_member uuid;
BEGIN
  SELECT s.owner_id, s.timezone INTO v_owner, v_timezone
    FROM public.stores s WHERE s.id = p_store AND s.status = 'ACTIVE' AND s.is_active;
  IF v_user IS NULL OR v_owner IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  SELECT r.role INTO v_role FROM public.user_store_roles r
    WHERE r.store_id = p_store AND r.user_id = v_user AND r.status = 'ACTIVE' AND r.deleted_at IS NULL
      AND (r.temporary_start_date IS NULL OR r.temporary_start_date <= (now() AT TIME ZONE v_timezone)::date)
      AND (r.temporary_end_date IS NULL OR r.temporary_end_date >= (now() AT TIME ZONE v_timezone)::date);
  SELECT su.id INTO v_member FROM public.store_users su
    WHERE su.store_id = p_store AND su.user_id = v_user AND su.is_active AND NOT su.is_guest;
  IF v_owner <> v_user AND (v_role IS NULL OR (v_role NOT IN ('MASTER', 'SUB_MANAGER', 'SUB') AND v_member IS NULL)) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT v_timezone, (v_owner = v_user OR coalesce(v_role IN ('MASTER', 'SUB_MANAGER', 'SUB'), false)), v_member;
END;
$$;
REVOKE ALL ON FUNCTION public.attendance_access(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.attendance_member_name(p_member uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(nullif(btrim(su.name), ''), nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'invited_name'), ''), nullif(btrim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1))
    FROM public.store_users su LEFT JOIN auth.users u ON u.id = su.user_id WHERE su.id = p_member;
$$;
REVOKE ALL ON FUNCTION public.attendance_member_name(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.attendance_snapshot(p_record uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT (to_jsonb(r) - 'account_id') || jsonb_build_object(
    'breaks', coalesce((SELECT jsonb_agg(to_jsonb(b) ORDER BY b.start_at) FROM public.attendance_breaks b WHERE b.attendance_id = r.id), '[]'::jsonb)
  ) FROM public.attendance_records r WHERE r.id = p_record;
$$;
REVOKE ALL ON FUNCTION public.attendance_snapshot(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.attendance_row(p_record uuid, p_history boolean)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.attendance_snapshot(p_record) || jsonb_build_object(
    'request', (SELECT to_jsonb(c) FROM public.attendance_correction_requests c WHERE c.attendance_id = p_record AND c.status = 'pending'),
    'history', CASE WHEN p_history THEN coalesce((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.recorded_at DESC, e.id DESC)
      FROM public.attendance_events e WHERE e.attendance_id = p_record), '[]'::jsonb) ELSE '[]'::jsonb END
  );
$$;
REVOKE ALL ON FUNCTION public.attendance_row(uuid, boolean) FROM PUBLIC, anon, authenticated;

-- Unrecorded shifts and saved attendance snapshots share one read model.
CREATE OR REPLACE FUNCTION public.attendance_overview(p_store uuid, p_date date DEFAULT NULL, p_to date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_access record;
  v_today date;
  v_from date;
  v_to date;
  v_rows jsonb;
  v_members jsonb;
BEGIN
  SELECT * INTO v_access FROM public.attendance_access(p_store);
  v_today := (now() AT TIME ZONE v_access.timezone)::date;
  v_from := coalesce(p_date, v_today);
  v_to := coalesce(p_to, v_from);
  IF v_to < v_from OR v_to - v_from > 31 THEN RAISE EXCEPTION 'invalid_range'; END IF;
  WITH saved AS (
    SELECT r.work_date, r.planned_start, r.clock_in_at, public.attendance_row(r.id, p_to IS NULL) AS item
      FROM public.attendance_records r
      WHERE r.store_id = p_store AND (v_access.is_manager OR r.member_id = v_access.member_id)
        AND (r.work_date BETWEEN v_from AND v_to OR (p_to IS NULL AND v_from = v_today AND r.clock_in_at IS NOT NULL AND r.clock_out_at IS NULL))
  ), planned AS (
    SELECT a.date AS work_date, (a.date + a.start_time) AT TIME ZONE v_access.timezone AS planned_start,
      NULL::timestamptz AS clock_in_at,
      jsonb_build_object('id', NULL, 'store_id', p_store, 'member_id', su.id, 'member_name', public.attendance_member_name(su.id),
        'assignment_id', a.id, 'work_date', a.date,
        'planned_start', (a.date + a.start_time) AT TIME ZONE v_access.timezone,
        'planned_end', (a.date + a.end_time + CASE WHEN a.end_time <= a.start_time THEN interval '1 day' ELSE interval '0' END) AT TIME ZONE v_access.timezone,
        'planned_break_seconds', coalesce(w.unpaid_break_min, 0) * 60,
        'clock_in_at', NULL, 'clock_out_at', NULL, 'break_seconds', 0, 'adjusted', false, 'reviewed', false,
        'version', 0, 'breaks', '[]'::jsonb, 'history', '[]'::jsonb, 'request', NULL) AS item
      FROM public.schedule_assignments a
      JOIN public.store_users su ON su.id = a.user_id AND su.store_id = p_store
      LEFT JOIN public.work_items w ON w.id = a.work_item_id AND w.store_id = p_store
      WHERE a.store_id = p_store AND a.status IN ('ASSIGNED', 'CONFIRMED')
        AND (v_access.is_manager OR su.id = v_access.member_id)
        AND (a.date BETWEEN v_from AND v_to OR (p_to IS NULL AND v_from = v_today AND a.date = v_today - 1 AND a.end_time <= a.start_time AND ((a.date + a.end_time + interval '1 day') AT TIME ZONE v_access.timezone) >= now()))
        AND NOT EXISTS (SELECT 1 FROM public.attendance_records r WHERE r.assignment_id = a.id)
  ), combined AS (SELECT * FROM saved UNION ALL SELECT * FROM planned)
  SELECT coalesce(jsonb_agg(item ORDER BY work_date, coalesce(planned_start, clock_in_at)), '[]'::jsonb) INTO v_rows FROM combined;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', su.id, 'name', public.attendance_member_name(su.id), 'is_guest', su.is_guest) ORDER BY su.name), '[]'::jsonb)
    INTO v_members FROM public.store_users su WHERE su.store_id = p_store AND su.is_active AND (v_access.is_manager OR su.id = v_access.member_id);
  RETURN jsonb_build_object('timezone', v_access.timezone, 'is_manager', v_access.is_manager, 'member_id', v_access.member_id,
    'today', v_today, 'date', v_from, 'to', v_to, 'now', now(), 'rows', v_rows, 'members', v_members);
END;
$$;
REVOKE ALL ON FUNCTION public.attendance_overview(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_overview(uuid, date, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.attendance_mutate(p_store uuid, p_payload jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_access record;
  v_user uuid := auth.uid();
  v_action text := p_payload->>'action';
  v_operation uuid := (p_payload->>'operationId')::uuid;
  v_record_id uuid := (p_payload->>'recordId')::uuid;
  v_assignment_id uuid := (p_payload->>'assignmentId')::uuid;
  v_member_id uuid := (p_payload->>'memberId')::uuid;
  v_version integer := (p_payload->>'version')::integer;
  v_reason text := btrim(coalesce(p_payload->>'reason', ''));
  v_request_id uuid := (p_payload->>'requestId')::uuid;
  v_account uuid;
  v_row public.attendance_records%ROWTYPE;
  v_member public.store_users%ROWTYPE;
  v_assignment public.schedule_assignments%ROWTYPE;
  v_break public.attendance_breaks%ROWTYPE;
  v_request public.attendance_correction_requests%ROWTYPE;
  v_existing uuid;
  v_now timestamptz;
  v_today date;
  v_date date;
  v_start timestamptz;
  v_end timestamptz;
  v_break_end timestamptz;
  v_rest integer;
  v_plan_start timestamptz;
  v_plan_end timestamptz;
  v_plan_break integer := 0;
  v_before jsonb;
  v_after jsonb;
  v_changed boolean;
BEGIN
  SELECT * INTO v_access FROM public.attendance_access(p_store);
  IF v_operation IS NULL OR v_version IS NULL OR v_version < 0 OR v_action IS NULL OR
    v_action NOT IN ('clock_in', 'clock_out', 'break_start', 'break_end', 'adjust', 'request', 'reject') THEN
    RAISE EXCEPTION 'invalid_input';
  END IF;
  IF v_action NOT IN ('adjust', 'reject') AND v_request_id IS NOT NULL THEN RAISE EXCEPTION 'invalid_input'; END IF;
  IF v_action NOT IN ('adjust', 'request', 'reject') THEN v_reason := ''; END IF;
  IF v_action IN ('adjust', 'reject') AND NOT v_access.is_manager THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;

  -- Resolve identity from persisted data, never from a caller-supplied account ID.
  IF v_record_id IS NOT NULL THEN
    SELECT * INTO v_row FROM public.attendance_records WHERE id = v_record_id AND store_id = p_store;
    IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
    v_member_id := v_row.member_id;
    v_assignment_id := v_row.assignment_id;
    v_account := v_row.account_id;
  ELSIF v_assignment_id IS NOT NULL THEN
    SELECT * INTO v_row FROM public.attendance_records WHERE assignment_id = v_assignment_id AND store_id = p_store;
    IF FOUND THEN
      v_member_id := v_row.member_id;
      v_account := v_row.account_id;
    ELSE
      SELECT * INTO v_assignment FROM public.schedule_assignments WHERE id = v_assignment_id AND store_id = p_store AND status IN ('ASSIGNED', 'CONFIRMED');
      IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
      v_member_id := v_assignment.user_id;
    END IF;
  ELSE
    v_member_id := coalesce(v_member_id, v_access.member_id);
  END IF;
  IF v_member_id IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF v_action NOT IN ('adjust', 'reject') AND v_member_id IS DISTINCT FROM v_access.member_id THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.stores WHERE id = p_store FOR SHARE;
  PERFORM 1 FROM public.user_store_roles WHERE store_id = p_store AND user_id = v_user FOR SHARE;
  SELECT * INTO v_member FROM public.store_users WHERE id = v_member_id AND store_id = p_store FOR SHARE;
  IF NOT FOUND AND v_row.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  v_account := coalesce(v_member.user_id, v_account);
  PERFORM pg_advisory_xact_lock(hashtextextended(coalesce(v_account, v_member_id)::text, 0));
  SELECT * INTO v_access FROM public.attendance_access(p_store);
  IF (v_action IN ('adjust', 'reject') AND NOT v_access.is_manager) OR
    (v_action NOT IN ('adjust', 'reject') AND v_member_id IS DISTINCT FROM v_access.member_id) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  v_now := clock_timestamp();
  v_today := (v_now AT TIME ZONE v_access.timezone)::date;

  SELECT e.attendance_id INTO v_existing FROM public.attendance_events e
    JOIN public.attendance_records r ON r.id = e.attendance_id
    WHERE e.operation_id = v_operation AND e.actor_id = v_user AND e.kind = v_action AND r.store_id = p_store AND r.member_id = v_member_id;
  IF FOUND THEN RETURN v_existing; END IF;

  IF v_record_id IS NOT NULL THEN
    SELECT * INTO v_row FROM public.attendance_records WHERE id = v_record_id AND store_id = p_store FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  ELSIF v_assignment_id IS NOT NULL THEN
    SELECT * INTO v_row FROM public.attendance_records WHERE assignment_id = v_assignment_id AND store_id = p_store FOR UPDATE;
  END IF;
  IF v_row.id IS NULL THEN
    IF v_version <> 0 OR v_action NOT IN ('clock_in', 'adjust', 'request') THEN RAISE EXCEPTION 'stale_record'; END IF;
    IF NOT coalesce(v_member.is_active, false) AND v_assignment_id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
    IF v_assignment_id IS NOT NULL THEN
      SELECT * INTO v_assignment FROM public.schedule_assignments WHERE id = v_assignment_id AND store_id = p_store AND user_id = v_member_id AND status IN ('ASSIGNED', 'CONFIRMED') FOR SHARE;
      IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
      v_date := v_assignment.date;
      v_plan_start := (v_date + v_assignment.start_time) AT TIME ZONE v_access.timezone;
      v_plan_end := (v_date + v_assignment.end_time + CASE WHEN v_assignment.end_time <= v_assignment.start_time THEN interval '1 day' ELSE interval '0' END) AT TIME ZONE v_access.timezone;
      SELECT coalesce(w.unpaid_break_min, 0) * 60 INTO v_plan_break FROM public.work_items w WHERE w.id = v_assignment.work_item_id AND w.store_id = p_store;
    ELSE
      v_date := CASE WHEN v_action = 'clock_in' THEN v_today ELSE coalesce((p_payload->>'date')::date, v_today) END;
    END IF;
    IF v_date > v_today THEN RAISE EXCEPTION 'invalid_time'; END IF;
    IF v_action = 'clock_in' AND NOT coalesce(v_date = v_today OR (v_date = v_today - 1 AND v_plan_end >= v_now), false) THEN RAISE EXCEPTION 'invalid_time'; END IF;
    INSERT INTO public.attendance_records(store_id, member_id, account_id, member_name, assignment_id, work_date, planned_start, planned_end, planned_break_seconds)
      VALUES (p_store, v_member_id, v_account, public.attendance_member_name(v_member_id), v_assignment_id, v_date, v_plan_start, v_plan_end, coalesce(v_plan_break, 0)) RETURNING * INTO v_row;
  END IF;
  IF v_row.version <> v_version THEN RAISE EXCEPTION 'stale_record'; END IF;
  v_before := public.attendance_snapshot(v_row.id);
  SELECT * INTO v_break FROM public.attendance_breaks WHERE attendance_id = v_row.id AND end_at IS NULL FOR UPDATE;
  SELECT * INTO v_request FROM public.attendance_correction_requests WHERE attendance_id = v_row.id AND status = 'pending' FOR UPDATE;

  -- Employee punches use the server clock and a strict state machine.
  IF v_action = 'clock_in' THEN
    IF v_row.clock_in_at IS NOT NULL OR v_row.clock_out_at IS NOT NULL OR
      NOT coalesce(v_row.work_date = v_today OR (v_row.work_date = v_today - 1 AND v_row.planned_end >= v_now), false) THEN RAISE EXCEPTION 'invalid_state'; END IF;
    v_start := v_now; v_end := NULL; v_rest := 0;
  ELSIF v_action = 'break_start' THEN
    IF v_row.clock_in_at IS NULL OR v_row.clock_out_at IS NOT NULL OR v_break.id IS NOT NULL OR v_now < v_row.clock_in_at THEN RAISE EXCEPTION 'invalid_state'; END IF;
    INSERT INTO public.attendance_breaks(attendance_id, start_at) VALUES (v_row.id, v_now);
  ELSIF v_action = 'break_end' THEN
    IF v_row.clock_in_at IS NULL OR v_row.clock_out_at IS NOT NULL OR v_break.id IS NULL OR v_now <= v_break.start_at THEN RAISE EXCEPTION 'invalid_state'; END IF;
    UPDATE public.attendance_breaks SET end_at = v_now, original_end_at = v_now WHERE id = v_break.id;
    UPDATE public.attendance_records SET break_seconds = break_seconds + floor(extract(epoch FROM v_now - v_break.start_at))::integer WHERE id = v_row.id;
  ELSIF v_action = 'clock_out' THEN
    IF v_row.clock_in_at IS NULL OR v_row.clock_out_at IS NOT NULL OR v_break.id IS NOT NULL OR v_now <= v_row.clock_in_at THEN RAISE EXCEPTION 'invalid_state'; END IF;
    v_start := v_row.clock_in_at; v_end := v_now; v_rest := v_row.break_seconds;
  ELSE
    IF length(v_reason) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'reason_required'; END IF;
    IF v_action = 'reject' THEN
      IF v_request.id IS NULL OR v_request.id IS DISTINCT FROM v_request_id THEN RAISE EXCEPTION 'stale_record'; END IF;
      UPDATE public.attendance_correction_requests SET status = 'rejected', resolved_by = v_user, resolved_at = v_now, resolution_reason = v_reason WHERE id = v_request.id;
    ELSE
      v_start := (p_payload->>'clockInAt')::timestamptz;
      v_end := (p_payload->>'clockOutAt')::timestamptz;
      v_rest := (p_payload->>'breakSeconds')::integer;
      v_break_end := (p_payload->>'breakEndAt')::timestamptz;
      IF v_start IS NULL OR v_start > v_now OR NOT isfinite(v_start) OR
        (v_end IS NOT NULL AND (v_end > v_now OR v_end <= v_start OR NOT isfinite(v_end))) OR
        (v_start AT TIME ZONE v_access.timezone)::date NOT BETWEEN v_row.work_date - 1 AND v_row.work_date + 1 OR v_rest IS NULL OR v_rest < 0 THEN
        RAISE EXCEPTION 'invalid_time';
      END IF;
      IF v_row.planned_start IS NULL AND (v_start AT TIME ZONE v_access.timezone)::date <> v_row.work_date THEN RAISE EXCEPTION 'invalid_time'; END IF;
      IF v_break.id IS NOT NULL THEN
        IF v_break_end IS NULL OR v_break_end <= v_break.start_at OR v_break_end > coalesce(v_end, v_now) OR v_break_end > v_now OR
          v_rest < floor(extract(epoch FROM v_break_end - v_break.start_at)) THEN RAISE EXCEPTION 'invalid_break'; END IF;
      ELSIF v_break_end IS NOT NULL THEN RAISE EXCEPTION 'invalid_break'; END IF;
      IF EXISTS (SELECT 1 FROM public.attendance_breaks b WHERE b.attendance_id = v_row.id AND
        (b.start_at < v_start OR coalesce(b.end_at, v_break_end) > coalesce(v_end, v_now))) THEN RAISE EXCEPTION 'invalid_break'; END IF;
      IF v_action = 'request' THEN
        IF v_request.id IS NOT NULL THEN RAISE EXCEPTION 'request_exists'; END IF;
      ELSE
        IF v_request_id IS NOT NULL AND v_request.id IS DISTINCT FROM v_request_id THEN RAISE EXCEPTION 'stale_record'; END IF;
        IF v_break.id IS NOT NULL THEN UPDATE public.attendance_breaks SET end_at = v_break_end WHERE id = v_break.id; END IF;
      END IF;
    END IF;
  END IF;

  IF v_action IN ('clock_in', 'clock_out', 'adjust', 'request') THEN
    IF v_rest > floor(extract(epoch FROM coalesce(v_end, v_now) - v_start)) THEN RAISE EXCEPTION 'invalid_break'; END IF;
    IF v_action <> 'request' AND EXISTS (
      SELECT 1 FROM public.attendance_records other
      LEFT JOIN public.store_users su ON su.id = other.member_id
      WHERE other.id <> v_row.id AND other.clock_in_at IS NOT NULL AND
        (other.member_id = v_member_id OR (v_account IS NOT NULL AND (other.account_id = v_account OR su.user_id = v_account))) AND
        tstzrange(other.clock_in_at, other.clock_out_at, '[)') && tstzrange(v_start, v_end, '[)')
    ) THEN RAISE EXCEPTION 'overlap'; END IF;
    IF v_action = 'request' THEN
      INSERT INTO public.attendance_correction_requests(attendance_id, requested_by, proposed_values, reason)
        VALUES (v_row.id, v_user, jsonb_build_object('clockInAt', v_start, 'clockOutAt', v_end, 'breakSeconds', v_rest, 'breakEndAt', v_break_end), v_reason)
        RETURNING id INTO v_request_id;
    ELSE
      v_changed := (v_row.clock_in_at, v_row.clock_out_at, v_row.break_seconds) IS DISTINCT FROM (v_start, v_end, v_rest) OR v_break_end IS NOT NULL;
      UPDATE public.attendance_records SET clock_in_at = v_start, clock_out_at = v_end, break_seconds = v_rest,
        adjusted = adjusted OR (v_action = 'adjust' AND v_changed), reviewed = (v_action = 'adjust' AND v_end IS NOT NULL) WHERE id = v_row.id;
      IF v_action = 'adjust' AND v_request_id IS NOT NULL THEN
        UPDATE public.attendance_correction_requests SET status = 'approved', resolved_by = v_user, resolved_at = v_now, resolution_reason = v_reason WHERE id = v_request_id;
      END IF;
    END IF;
  END IF;
  UPDATE public.attendance_records SET version = version + 1 WHERE id = v_row.id;
  v_after := public.attendance_snapshot(v_row.id);
  IF v_action = 'request' THEN v_after := v_after || jsonb_build_object('requested', (SELECT c.proposed_values FROM public.attendance_correction_requests c WHERE c.id = v_request_id)); END IF;
  INSERT INTO public.attendance_events(attendance_id, operation_id, actor_id, kind, recorded_at, before_values, after_values, reason, correction_request_id)
    VALUES (v_row.id, v_operation, v_user, v_action, v_now, v_before, v_after, nullif(v_reason, ''), v_request_id);
  RETURN v_row.id;
END;
$$;
REVOKE ALL ON FUNCTION public.attendance_mutate(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_mutate(uuid, jsonb) TO authenticated;
