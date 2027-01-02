-- Security-definer functions must not resolve relations from a caller's
-- temporary schema. Keep the existing trigger behavior and qualify all tables.
-- This shared timestamp trigger only uses NEW and the built-in now().
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.user_stats(user_id) VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.user_stats(user_id) VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger functions only need to be executable by the trigger owner.
REVOKE ALL ON FUNCTION public.handle_new_user(), public.handle_new_profile()
  FROM PUBLIC, anon, authenticated;

-- Legacy XP ledger rows are written only by trusted server functions.
REVOKE INSERT, UPDATE, DELETE ON public.xp_transactions, public.xp_audit_log
  FROM PUBLIC, anon, authenticated;

-- Scoring and session state are server-owned. Remove legacy write policies
-- as well as grants so a future grant cannot restore client-side scoring.
DROP POLICY IF EXISTS "Users can insert own quiz sessions" ON public.quiz_sessions;
DROP POLICY IF EXISTS "Users can update own quiz sessions" ON public.quiz_sessions;
DROP POLICY IF EXISTS "Users can insert own matching sessions" ON public.matching_sessions;
DROP POLICY IF EXISTS "Users can update own matching sessions" ON public.matching_sessions;
DROP POLICY IF EXISTS "Users can insert own answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can insert own XP transactions" ON public.xp_transactions;
REVOKE INSERT, UPDATE, DELETE ON public.quiz_sessions, public.matching_sessions,
  public.user_answers FROM PUBLIC, anon, authenticated;

-- Pin the remaining legacy definers to trusted schemas. Explicitly placing
-- pg_temp last prevents temporary relations from shadowing public tables.
DO $$
DECLARE f record;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS signature, p.proname
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef
      AND p.proname IN ('award_user_xp', 'check_and_award_achievements',
        'update_user_stats_after_quiz', 'admin_adjust_xp')
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path TO pg_catalog, public, pg_temp', f.signature);
    IF f.proname <> 'admin_adjust_xp' THEN
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.signature);
    END IF;
  END LOOP;
END $$;
