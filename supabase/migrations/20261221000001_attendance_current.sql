-- The shared header reads only the caller's open shift, across stores.
CREATE OR REPLACE FUNCTION public.attendance_current()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'store_id', record.store_id,
    'worked_seconds', greatest(0, floor(extract(epoch FROM
      (coalesce(rest.start_at, now()) - record.clock_in_at))) - record.break_seconds),
    'break_elapsed_seconds', CASE WHEN rest.start_at IS NOT NULL
      THEN greatest(0, floor(extract(epoch FROM now() - rest.start_at))) END
  )
  FROM public.attendance_records record
  LEFT JOIN public.attendance_breaks rest
    ON rest.attendance_id = record.id AND rest.end_at IS NULL
  WHERE record.account_id = (SELECT auth.uid())
    AND record.clock_in_at IS NOT NULL AND record.clock_out_at IS NULL;
$$;

REVOKE ALL ON FUNCTION public.attendance_current() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_current() TO authenticated;
