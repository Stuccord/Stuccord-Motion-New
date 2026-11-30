-- Paid plans through Paddle: one row per account with a subscription (its
-- plan comes from the Paddle price; src/lib/plans.ts has what each plan
-- includes), and the Paddle events already handled, so a repeat delivery is
-- applied once. Both are written by the server only (the Paddle webhook,
-- src/routes/api/public/paddle-webhook.ts); people can read their own
-- subscription.
--
-- Additive and safe to run more than once.

CREATE TABLE IF NOT EXISTS public.subscriptions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'creator', 'pro')),
  -- Paddle's status: active, trialing, past_due (a renewal is being retried:
  -- the plan stays), paused or canceled (back to Free).
  status TEXT NOT NULL,
  billing_interval TEXT CHECK (billing_interval IN ('month', 'year')),
  paddle_subscription_id TEXT UNIQUE,
  paddle_customer_id TEXT,
  paddle_price_id TEXT,
  -- When the paid-for period ends (renews, or ends after a cancel).
  current_period_end TIMESTAMPTZ,
  -- Set when it's been cancelled and stops at the end of the period.
  cancel_at TIMESTAMPTZ,
  -- The Paddle event this row was last written from: older events that
  -- arrive late are skipped.
  last_event_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON public.subscriptions (paddle_customer_id);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their own subscription" ON public.subscriptions;
CREATE POLICY "Users read their own subscription"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

CREATE TABLE IF NOT EXISTS public.billing_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.billing_events TO service_role;

-- With two-factor on, reading it needs the second step too (like the other
-- tables; see 20261031120000_mfa_enforcement.sql).
DO $$
BEGIN
  IF to_regprocedure('public.mfa_satisfied()') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_policies
       WHERE schemaname = 'public' AND tablename = 'subscriptions' AND policyname = 'mfa required'
     ) THEN
    CREATE POLICY "mfa required" ON public.subscriptions AS RESTRICTIVE FOR ALL TO authenticated
      USING (public.mfa_satisfied()) WITH CHECK (public.mfa_satisfied());
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
