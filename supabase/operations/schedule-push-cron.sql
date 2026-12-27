-- Run against the target Supabase project after saving schedule_push_app_origin
-- and schedule_push_cron_secret in Vault and deploying the app's push runner.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'schedule_push_app_origin' AND decrypted_secret ~ '^https://[[:alnum:].-]+$'
  ) OR NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'schedule_push_cron_secret' AND length(decrypted_secret) >= 32
  ) THEN
    RAISE EXCEPTION 'Configure the schedule push origin and runner secret in Vault';
  END IF;
END;
$$;

SELECT cron.schedule('workeasy-schedule-push', '* * * * *', $job$
  SELECT net.http_post(
    url := origin.decrypted_secret || '/api/internal/schedule-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || runner.decrypted_secret
    ),
    timeout_milliseconds := 45000
  )
  FROM vault.decrypted_secrets origin
  CROSS JOIN vault.decrypted_secrets runner
  WHERE origin.name = 'schedule_push_app_origin'
    AND runner.name = 'schedule_push_cron_secret'
    AND EXISTS (
      SELECT 1 FROM public.schedule_push_deliveries delivery WHERE delivery.available_at <= now()
    );
$job$);
COMMIT;
