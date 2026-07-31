CREATE OR REPLACE FUNCTION public.create_default_store_settings(store_uuid UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  settings_id UUID;
BEGIN
  INSERT INTO public.store_settings (
    store_id,
    business_hours,
    shift_policy,
    chat_policy,
    contact_info
  ) VALUES (
    store_uuid,
    '{
      "monday": {"open": "09:00", "close": "18:00", "enabled": true},
      "tuesday": {"open": "09:00", "close": "18:00", "enabled": true},
      "wednesday": {"open": "09:00", "close": "18:00", "enabled": true},
      "thursday": {"open": "09:00", "close": "18:00", "enabled": true},
      "friday": {"open": "09:00", "close": "18:00", "enabled": true},
      "saturday": {"open": "10:00", "close": "17:00", "enabled": true},
      "sunday": {"open": "10:00", "close": "17:00", "enabled": false}
    }'::JSONB,
    '{
      "min_shift_hours": 4,
      "max_shift_hours": 8,
      "break_time_minutes": 30,
      "overtime_threshold_hours": 40
    }'::JSONB,
    '{
      "global_chat_enabled": true,
      "store_chat_enabled": true,
      "announcement_pin_limit": 5,
      "mention_notifications": true
    }'::JSONB,
    '{"phone": "", "email": "", "address": "", "website": ""}'::JSONB
  )
  ON CONFLICT (store_id) DO UPDATE SET store_id = EXCLUDED.store_id
  RETURNING id INTO settings_id;

  RETURN settings_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_default_store_settings(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_default_store_settings(UUID)
  TO authenticated, service_role;
