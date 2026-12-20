-- Aggregate only stores for which the caller currently has attendance management access.
-- The existing per-store overview preserves planned snapshots and unrecorded shifts.
CREATE OR REPLACE FUNCTION public.attendance_analytics(p_from date, p_to date, p_store uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_stores jsonb;
  v_rows jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF p_from IS NULL OR p_to IS NULL OR NOT isfinite(p_from) OR NOT isfinite(p_to)
    OR p_to < p_from OR p_to - p_from > 31 THEN RAISE EXCEPTION 'invalid_range'; END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'timezone', s.timezone)
    ORDER BY s.name, s.id), '[]'::jsonb) INTO v_stores
    FROM public.stores s
    WHERE s.status = 'ACTIVE' AND s.is_active AND (
      s.owner_id = v_user OR EXISTS (
        SELECT 1 FROM public.user_store_roles role
        WHERE role.store_id = s.id AND role.user_id = v_user AND role.status = 'ACTIVE'
          AND role.deleted_at IS NULL AND role.role IN ('MASTER', 'SUB_MANAGER', 'SUB')
          AND (role.temporary_start_date IS NULL OR role.temporary_start_date <= (now() AT TIME ZONE s.timezone)::date)
          AND (role.temporary_end_date IS NULL OR role.temporary_end_date >= (now() AT TIME ZONE s.timezone)::date)
      )
    );

  IF jsonb_array_length(v_stores) = 0 OR (p_store IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_stores) AS store WHERE (store->>'id')::uuid = p_store
  )) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;

  WITH managed_stores AS (
    SELECT store.id FROM jsonb_to_recordset(v_stores) AS store(id uuid, name text, timezone text)
    WHERE p_store IS NULL OR store.id = p_store
  ), attendance AS (
    SELECT s.id AS store_id, entry.item
    FROM managed_stores s
    CROSS JOIN LATERAL jsonb_array_elements(public.attendance_overview(s.id, p_from, p_to)->'rows') AS entry(item)
  ), identified AS (
    SELECT a.item, a.store_id, coalesce(record.account_id, member.user_id) AS account_id
    FROM attendance a
    LEFT JOIN public.attendance_records record ON record.id = (a.item->>'id')::uuid
      AND record.store_id = a.store_id AND record.member_id = (a.item->>'member_id')::uuid
    LEFT JOIN public.store_users member ON member.id = (a.item->>'member_id')::uuid AND member.store_id = a.store_id
  )
  SELECT coalesce(jsonb_agg(
    (item - 'history' - 'request') || jsonb_build_object(
      'identity_key', CASE WHEN account_id IS NOT NULL THEN 'account:' || account_id::text
        ELSE 'member:' || store_id::text || ':' || (item->>'member_id') END,
      'account_linked', account_id IS NOT NULL,
      'request', coalesce(item->'request' <> 'null'::jsonb, false)
    ) ORDER BY item->>'work_date' DESC, store_id, item->>'member_name', item->>'assignment_id', item->>'id'), '[]'::jsonb)
    INTO v_rows FROM identified;

  RETURN jsonb_build_object('date', p_from, 'to', p_to, 'now', now(), 'stores', v_stores, 'rows', v_rows);
END;
$$;

REVOKE ALL ON FUNCTION public.attendance_analytics(date, date, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_analytics(date, date, uuid) TO authenticated;
