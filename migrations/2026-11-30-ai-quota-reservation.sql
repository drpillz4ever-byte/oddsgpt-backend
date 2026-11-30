-- OddsGPT AI quota reservation: atomic daily limits and duplicate-request protection.
-- Safe to apply repeatedly. This migration does not alter customer subscriptions or payments.

CREATE TABLE IF NOT EXISTS public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  date date NOT NULL,
  count integer NOT NULL DEFAULT 0 CHECK (count >= 0),
  plan text,
  last_hash text,
  last_answer text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_email_date_uidx
  ON public.ai_usage (lower(email), date);

CREATE TABLE IF NOT EXISTS public.ai_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  date date NOT NULL,
  request_id text NOT NULL,
  plan text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ai_requests_email_date_request_uidx
  ON public.ai_requests (lower(email), date, request_id);

-- Recreate the reservation RPC to ensure its return shape matches the backend.
DROP FUNCTION IF EXISTS public.oddsgpt_reserve_ai_request(text, date, text, integer, text);
CREATE FUNCTION public.oddsgpt_reserve_ai_request(
  p_email text,
  p_date date,
  p_plan text,
  p_limit integer,
  p_request_id text
)
RETURNS TABLE(allowed boolean, used integer, duplicate boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_used integer;
BEGIN
  IF p_email IS NULL OR btrim(p_email) = '' OR p_date IS NULL
     OR p_request_id IS NULL OR btrim(p_request_id) = ''
     OR p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'Invalid AI quota reservation arguments';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(lower(p_email)), hashtext(p_date::text));

  IF EXISTS (
    SELECT 1 FROM public.ai_requests r
    WHERE lower(r.email) = lower(p_email)
      AND r.date::text = p_date::text
      AND r.request_id = p_request_id
  ) THEN
    SELECT COALESCE(u.count, 0) INTO v_used
    FROM public.ai_usage u
    WHERE lower(u.email) = lower(p_email) AND u.date::text = p_date::text;
    RETURN QUERY SELECT false, COALESCE(v_used, 0), true;
    RETURN;
  END IF;

  SELECT COALESCE(u.count, 0) INTO v_used
  FROM public.ai_usage u
  WHERE lower(u.email) = lower(p_email) AND u.date::text = p_date::text
  FOR UPDATE;

  v_used := COALESCE(v_used, 0);
  IF v_used >= p_limit THEN
    RETURN QUERY SELECT false, v_used, false;
    RETURN;
  END IF;

  INSERT INTO public.ai_usage(email, date, count, plan, updated_at)
  VALUES (lower(p_email), p_date::text, v_used + 1, p_plan, now())
  ON CONFLICT (lower(email), date)
  DO UPDATE SET count = public.ai_usage.count + 1,
                plan = EXCLUDED.plan,
                updated_at = now()
  RETURNING public.ai_usage.count INTO v_used;

  INSERT INTO public.ai_requests(email, date, request_id, plan)
  VALUES (lower(p_email), p_date::text, p_request_id, p_plan);

  RETURN QUERY SELECT true, v_used, false;
END;
$$;

-- Release a reservation only when the matching request record exists.
-- This makes retries safe and prevents quota counts from going negative.
DROP FUNCTION IF EXISTS public.oddsgpt_release_ai_request(text, date, text);
CREATE FUNCTION public.oddsgpt_release_ai_request(
  p_email text,
  p_date date,
  p_request_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_id uuid;
BEGIN
  IF p_email IS NULL OR btrim(p_email) = '' OR p_date IS NULL
     OR p_request_id IS NULL OR btrim(p_request_id) = '' THEN
    RAISE EXCEPTION 'Invalid AI quota release arguments';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(lower(p_email)), hashtext(p_date::text));

  DELETE FROM public.ai_requests
  WHERE lower(email) = lower(p_email)
    AND date::text = p_date::text
    AND request_id = p_request_id
  RETURNING id INTO v_deleted_id;

  IF v_deleted_id IS NOT NULL THEN
    UPDATE public.ai_usage
    SET count = GREATEST(count - 1, 0),
        updated_at = now()
    WHERE lower(email) = lower(p_email)
      AND date::text = p_date::text;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.oddsgpt_reserve_ai_request(text, date, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.oddsgpt_reserve_ai_request(text, date, text, integer, text) TO service_role;
REVOKE ALL ON FUNCTION public.oddsgpt_release_ai_request(text, date, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.oddsgpt_release_ai_request(text, date, text) TO service_role;
