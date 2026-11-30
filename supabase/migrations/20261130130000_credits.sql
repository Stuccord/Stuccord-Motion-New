-- Credits: every AI action (an AI edit, a picture, an animated clip, a music
-- track, Studio voice, an AI voiceover) costs credits (src/lib/plans.ts,
-- CREDIT_COSTS). A plan gives credits each billing month (they end with the
-- month); credit packs bought on Paddle last 12 months. Spending takes the
-- credits that end soonest first; a failed action gives them back.
--
-- credit_grants: credits given (plan month, pack, adjustment), with what's left.
-- credit_spends: credits used, which grants they came from, and if given back.
-- Written by the server only, through spend_credits / refund_credits (which
-- only the server may call); people can read their own.
--
-- Additive and safe to run more than once. Run after 20261130120000_subscriptions.sql.

CREATE TABLE IF NOT EXISTS public.credit_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('plan', 'pack', 'adjust')),
  -- What it's for, once: plan:<user>:<period start>[:<plan>], pack:<Paddle transaction>.
  ref TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  remaining INTEGER NOT NULL CHECK (remaining >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_credit_grants_live
  ON public.credit_grants (user_id, expires_at) WHERE remaining > 0;

CREATE TABLE IF NOT EXISTS public.credit_spends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- ai_edit, picture, clip, music, studio_voice, ai_voice
  action TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  -- Ties the spend to the work, e.g. clip:<request id>, to give it back if it fails.
  ref TEXT,
  -- [{ "grant": <credit_grants.id>, "amount": n }]
  allocations JSONB NOT NULL DEFAULT '[]'::jsonb,
  refunded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_credit_spends_user ON public.credit_spends (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_spends_ref ON public.credit_spends (user_id, ref);

ALTER TABLE public.credit_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_spends ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their own credit grants" ON public.credit_grants;
CREATE POLICY "Users read their own credit grants"
  ON public.credit_grants FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users read their own credit spends" ON public.credit_spends;
CREATE POLICY "Users read their own credit spends"
  ON public.credit_spends FOR SELECT TO authenticated USING (auth.uid() = user_id);

GRANT SELECT ON public.credit_grants, public.credit_spends TO authenticated;
GRANT ALL ON public.credit_grants, public.credit_spends TO service_role;

-- Takes p_amount credits from the user's live grants, soonest-ending first,
-- and records the spend; raises 'not_enough_credits' (and changes nothing)
-- when there aren't enough. The grants are locked, so two spends at once
-- can't use the same credits.
CREATE OR REPLACE FUNCTION public.spend_credits(
  p_user UUID,
  p_amount INTEGER,
  p_action TEXT,
  p_project UUID DEFAULT NULL,
  p_ref TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  need INTEGER := p_amount;
  taken INTEGER;
  alloc JSONB := '[]'::jsonb;
  g RECORD;
  spend_id UUID;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'bad_amount';
  END IF;
  FOR g IN
    SELECT id, remaining FROM public.credit_grants
    WHERE user_id = p_user AND remaining > 0 AND expires_at > now()
    ORDER BY expires_at, created_at
    FOR UPDATE
  LOOP
    EXIT WHEN need <= 0;
    taken := LEAST(g.remaining, need);
    UPDATE public.credit_grants SET remaining = remaining - taken WHERE id = g.id;
    alloc := alloc || jsonb_build_array(jsonb_build_object('grant', g.id, 'amount', taken));
    need := need - taken;
  END LOOP;
  IF need > 0 THEN
    RAISE EXCEPTION 'not_enough_credits';
  END IF;
  INSERT INTO public.credit_spends (user_id, action, amount, project_id, ref, allocations)
  VALUES (p_user, p_action, p_amount, p_project, p_ref, alloc)
  RETURNING id INTO spend_id;
  RETURN spend_id;
END;
$$;

-- Gives a spend's credits back to the grants they came from (once). Credits
-- whose grant has ended meanwhile stay ended. True when it gave them back.
CREATE OR REPLACE FUNCTION public.refund_credits(p_spend UUID) RETURNS BOOLEAN
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  alloc JSONB;
  item JSONB;
BEGIN
  UPDATE public.credit_spends SET refunded_at = now()
  WHERE id = p_spend AND refunded_at IS NULL
  RETURNING allocations INTO alloc;
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  FOR item IN SELECT * FROM jsonb_array_elements(alloc) LOOP
    UPDATE public.credit_grants
    SET remaining = remaining + (item->>'amount')::INTEGER
    WHERE id = (item->>'grant')::UUID;
  END LOOP;
  RETURN TRUE;
END;
$$;

-- Only the app's server may spend or give back credits.
REVOKE ALL ON FUNCTION public.spend_credits(UUID, INTEGER, TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_credits(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_credits(UUID, INTEGER, TEXT, UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_credits(UUID) TO service_role;

-- With two-factor on, reading them needs the second step too (like the other
-- tables; see 20261031120000_mfa_enforcement.sql).
DO $$
DECLARE t TEXT;
BEGIN
  IF to_regprocedure('public.mfa_satisfied()') IS NOT NULL THEN
    FOREACH t IN ARRAY ARRAY['credit_grants', 'credit_spends'] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = t AND policyname = 'mfa required'
      ) THEN
        EXECUTE format(
          'CREATE POLICY "mfa required" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.mfa_satisfied()) WITH CHECK (public.mfa_satisfied())',
          t
        );
      END IF;
    END LOOP;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
