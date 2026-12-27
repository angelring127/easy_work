CREATE TABLE public.schedule_push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES auth.sessions(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth_secret text NOT NULL,
  locale text NOT NULL CHECK (locale IN ('ko', 'en', 'ja'))
);
CREATE INDEX schedule_push_subscriptions_account_idx ON public.schedule_push_subscriptions (account_id);
CREATE INDEX schedule_push_subscriptions_session_idx ON public.schedule_push_subscriptions (session_id);
ALTER TABLE public.schedule_push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.schedule_push_subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_push_subscriptions TO service_role;

CREATE TABLE public.schedule_push_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  change_id uuid NOT NULL REFERENCES public.employee_schedule_changes(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.schedule_push_subscriptions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  available_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  claim_token uuid,
  UNIQUE (change_id, subscription_id)
);
CREATE INDEX schedule_push_deliveries_ready_idx ON public.schedule_push_deliveries (available_at, id);
CREATE INDEX schedule_push_deliveries_subscription_idx ON public.schedule_push_deliveries (subscription_id);
ALTER TABLE public.schedule_push_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.schedule_push_deliveries FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.schedule_push_deliveries TO service_role;

CREATE FUNCTION public.register_schedule_push(
  p_account uuid, p_session uuid, p_previous uuid, p_endpoint text,
  p_p256dh text, p_auth text, p_locale text
)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  registered uuid;
BEGIN
  INSERT INTO public.schedule_push_subscriptions (account_id, session_id, endpoint, p256dh, auth_secret, locale)
  VALUES (p_account, p_session, p_endpoint, p_p256dh, p_auth, p_locale)
  ON CONFLICT (endpoint) DO UPDATE SET
    account_id = excluded.account_id, session_id = excluded.session_id,
    p256dh = excluded.p256dh, auth_secret = excluded.auth_secret, locale = excluded.locale
  WHERE schedule_push_subscriptions.account_id = p_account
    OR (schedule_push_subscriptions.p256dh = p_p256dh AND schedule_push_subscriptions.auth_secret = p_auth)
  RETURNING id INTO registered;

  IF registered IS NULL THEN RETURN NULL; END IF;

  DELETE FROM public.schedule_push_subscriptions
  WHERE id = p_previous AND id <> registered AND account_id = p_account AND session_id = p_session;
  RETURN registered;
END;
$$;
REVOKE ALL ON FUNCTION public.register_schedule_push(uuid, uuid, uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_schedule_push(uuid, uuid, uuid, text, text, text, text) TO service_role;

CREATE FUNCTION public.enqueue_schedule_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.schedule_push_deliveries (change_id, subscription_id)
  SELECT NEW.id, subscription.id
  FROM public.schedule_push_subscriptions subscription
  WHERE subscription.account_id = NEW.account_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enqueue_schedule_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER enqueue_schedule_push
AFTER INSERT ON public.employee_schedule_changes
FOR EACH ROW EXECUTE FUNCTION public.enqueue_schedule_push();

CREATE FUNCTION public.claim_schedule_push()
RETURNS TABLE (
  id uuid, claim_token uuid, attempts integer, change_id uuid, subscription_id uuid,
  session_id uuid, endpoint text, p256dh text, auth_secret text, locale text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_column
BEGIN
  -- Old, revoked and exhausted deliveries are discarded without contacting the provider.
  DELETE FROM public.schedule_push_deliveries d
  WHERE d.available_at <= now() AND (
    d.created_at <= now() - interval '24 hours' OR d.attempts >= 5
    OR NOT EXISTS (
      SELECT 1 FROM public.schedule_push_subscriptions subscription
      JOIN auth.sessions session ON session.id = subscription.session_id
        AND session.user_id = subscription.account_id
        AND (session.not_after IS NULL OR session.not_after > now())
      JOIN public.employee_schedule_changes change ON change.id = d.change_id
        AND change.account_id = subscription.account_id
      JOIN public.stores store ON store.id = change.store_id
        AND store.is_active AND store.status = 'ACTIVE'
      JOIN public.store_users member ON member.store_id = store.id
        AND member.user_id = change.account_id AND member.is_active AND NOT member.is_guest
      WHERE subscription.id = d.subscription_id AND CASE
        WHEN store.timezone IN (SELECT name FROM pg_catalog.pg_timezone_names) THEN
          store.owner_id = member.user_id OR EXISTS (
            SELECT 1 FROM public.user_store_roles role
            WHERE role.store_id = store.id AND role.user_id = member.user_id
              AND role.status = 'ACTIVE' AND role.deleted_at IS NULL
              AND (role.temporary_start_date IS NULL OR role.temporary_start_date <= (now() AT TIME ZONE store.timezone)::date)
              AND (role.temporary_end_date IS NULL OR role.temporary_end_date >= (now() AT TIME ZONE store.timezone)::date)
          )
        ELSE false
      END
    )
  );

  RETURN QUERY
  WITH candidates AS (
    SELECT delivery.id FROM public.schedule_push_deliveries delivery
    WHERE delivery.available_at <= now()
    ORDER BY delivery.available_at, delivery.id
    LIMIT 10
    FOR UPDATE OF delivery SKIP LOCKED
  ), claimed AS (
    UPDATE public.schedule_push_deliveries delivery
    SET available_at = now() + interval '2 minutes',
      attempts = delivery.attempts + 1, claim_token = gen_random_uuid()
    FROM candidates WHERE delivery.id = candidates.id
    RETURNING delivery.id, delivery.claim_token, delivery.attempts, delivery.change_id, delivery.subscription_id
  )
  SELECT claimed.id, claimed.claim_token, claimed.attempts, claimed.change_id, claimed.subscription_id,
    subscription.session_id, subscription.endpoint, subscription.p256dh, subscription.auth_secret, subscription.locale
  FROM claimed
  JOIN public.schedule_push_subscriptions subscription ON subscription.id = claimed.subscription_id
  JOIN public.employee_schedule_changes change ON change.id = claimed.change_id
    AND change.account_id = subscription.account_id;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_schedule_push() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_schedule_push() TO service_role;

-- pg_net queues request headers, so they contain only a short-lived HMAC and nonce.
CREATE TABLE public.schedule_push_requests (
  nonce uuid PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX schedule_push_requests_received_idx ON public.schedule_push_requests (received_at);
ALTER TABLE public.schedule_push_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.schedule_push_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.schedule_push_requests TO service_role;

CREATE FUNCTION public.accept_schedule_push_request(p_nonce uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.schedule_push_requests WHERE received_at < now() - interval '5 minutes';
  INSERT INTO public.schedule_push_requests (nonce) VALUES (p_nonce) ON CONFLICT DO NOTHING;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.accept_schedule_push_request(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_schedule_push_request(uuid) TO service_role;

CREATE FUNCTION public.employee_schedule_change_detail(p_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'id', change.id, 'assignment_id', change.assignment_id, 'work_date', change.work_date,
    'store_name', membership.store_name, 'created_at', change.created_at, 'read_at', change.read_at,
    'previous_start', change.previous_start, 'previous_end', change.previous_end,
    'new_start', change.new_start, 'new_end', change.new_end,
    'can_open', EXISTS (
      SELECT 1 FROM public.schedule_assignments assignment
      WHERE assignment.id = change.assignment_id AND assignment.store_id = change.store_id
        AND assignment.status IN ('ASSIGNED', 'CONFIRMED')
        AND assignment.user_id IN (membership.member_id, change.account_id)
    )
  )
  FROM public.employee_schedule_changes change
  JOIN public.employee_schedule_memberships() membership ON membership.store_id = change.store_id
  WHERE change.id = p_id AND change.account_id = (SELECT auth.uid())
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.employee_schedule_change_detail(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.employee_schedule_change_detail(uuid) TO authenticated;
