-- Execute only in the disposable PostgreSQL test cluster. All fixtures roll back.
BEGIN;
INSERT INTO auth.users(id,email) VALUES
  ('31000000-0000-4000-8000-000000000001','security-a@example.invalid'),
  ('31000000-0000-4000-8000-000000000002','security-b@example.invalid'),
  ('31000000-0000-4000-8000-000000000003','security-admin@example.invalid');
INSERT INTO public.profiles(id,username,is_admin) VALUES
  ('31000000-0000-4000-8000-000000000001','security_a',false),
  ('31000000-0000-4000-8000-000000000002','security_b',false),
  ('31000000-0000-4000-8000-000000000003','security_admin',true);
INSERT INTO public.quiz_sessions(id,user_id,mode) VALUES
  ('32000000-0000-4000-8000-000000000001','31000000-0000-4000-8000-000000000001','quiz'),
  ('32000000-0000-4000-8000-000000000002','31000000-0000-4000-8000-000000000002','quiz');
INSERT INTO public.matching_sessions(user_id) VALUES
  ('31000000-0000-4000-8000-000000000001'),('31000000-0000-4000-8000-000000000002');
INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,explanation,scripture_reference)
  VALUES ('33000000-0000-4000-8000-000000000001','true_false','old','Genesis','test','easy','Fixture','Fixture','Genesis 1');
INSERT INTO public.user_answers(user_id,session_id,question_id,is_correct) VALUES
  ('31000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001','33000000-0000-4000-8000-000000000001',true),
  ('31000000-0000-4000-8000-000000000002','32000000-0000-4000-8000-000000000002','33000000-0000-4000-8000-000000000001',false);
INSERT INTO public.user_achievements(user_id,achievement_id) VALUES
  ('31000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000003'),
  ('31000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000003');
INSERT INTO public.daily_challenges(id,date,question_ids,config) VALUES
  ('34000000-0000-4000-8000-000000000001','2099-01-01',ARRAY['33000000-0000-4000-8000-000000000001'::uuid],'{}');
INSERT INTO public.daily_challenge_completions(user_id,challenge_id) VALUES
  ('31000000-0000-4000-8000-000000000001','34000000-0000-4000-8000-000000000001'),
  ('31000000-0000-4000-8000-000000000002','34000000-0000-4000-8000-000000000001');
INSERT INTO public.xp_transactions(user_id,quiz_attempt_id,question_id,xp_earned) VALUES
  ('31000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001','33000000-0000-4000-8000-000000000001',10),
  ('31000000-0000-4000-8000-000000000002','32000000-0000-4000-8000-000000000002','33000000-0000-4000-8000-000000000001',0);

-- Mirror the Data API's read grants. RLS must still filter private rows.
GRANT SELECT ON public.profiles, public.user_stats, public.quiz_sessions,
  public.matching_sessions, public.user_answers, public.user_achievements,
  public.daily_challenge_completions, public.xp_transactions TO anon, authenticated;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
DO $test$
DECLARE t text; n bigint;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','user_stats','quiz_sessions','matching_sessions',
    'user_answers','user_achievements','daily_challenge_completions','xp_transactions'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I',t) INTO n;
    IF n <> 0 THEN RAISE EXCEPTION 'Anonymous role sees private rows in %',t; END IF;
  END LOOP;
  IF public.is_admin() THEN RAISE EXCEPTION 'Anonymous role is admin'; END IF;
END $test$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','31000000-0000-4000-8000-000000000001',true);
-- Attempt to shadow the real profile relation before the first is_admin call.
CREATE TEMP TABLE profiles(id uuid, is_admin boolean);
INSERT INTO pg_temp.profiles VALUES ('31000000-0000-4000-8000-000000000001',true);
DO $test$
DECLARE t text; own_count bigint; other_count bigint; affected integer;
BEGIN
  IF public.is_admin() THEN RAISE EXCEPTION 'Temporary profile forged admin status'; END IF;
  FOREACH t IN ARRAY ARRAY['user_stats','quiz_sessions','matching_sessions','user_answers',
    'user_achievements','daily_challenge_completions','xp_transactions'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id=$1',t)
      INTO own_count USING '31000000-0000-4000-8000-000000000001'::uuid;
    EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id=$1',t)
      INTO other_count USING '31000000-0000-4000-8000-000000000002'::uuid;
    IF own_count <> 1 OR other_count <> 0 THEN
      RAISE EXCEPTION 'Account isolation failed for % (own %, other %)',t,own_count,other_count;
    END IF;
  END LOOP;
  UPDATE public.profiles SET display_name='Updated A' WHERE id='31000000-0000-4000-8000-000000000001';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'Own profile update failed'; END IF;
  UPDATE public.profiles SET display_name='Tampered B' WHERE id='31000000-0000-4000-8000-000000000002';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'Other profile update succeeded'; END IF;
  BEGIN
    UPDATE public.profiles SET is_admin=true WHERE id=auth.uid();
    RAISE EXCEPTION 'Player promoted their own profile';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.xp_transactions(user_id,quiz_attempt_id,question_id,xp_earned)
    VALUES (auth.uid(),'32000000-0000-4000-8000-000000000001',
      '33000000-0000-4000-8000-000000000001',999);
    RAISE EXCEPTION 'Player inserted an XP transaction';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.quiz_sessions(user_id,mode) VALUES (auth.uid(),'quiz');
    RAISE EXCEPTION 'Player created a quiz session directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.quiz_sessions SET mode='quiz' WHERE user_id=auth.uid();
    RAISE EXCEPTION 'Player updated a quiz session directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.matching_sessions(user_id) VALUES (auth.uid());
    RAISE EXCEPTION 'Player created a matching session directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.matching_sessions SET user_id=auth.uid() WHERE user_id=auth.uid();
    RAISE EXCEPTION 'Player updated a matching session directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.user_answers(user_id,session_id,question_id,is_correct)
    VALUES (auth.uid(),'32000000-0000-4000-8000-000000000001',
      '33000000-0000-4000-8000-000000000001',true);
    RAISE EXCEPTION 'Player inserted an answer directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM correct_option_id FROM public.questions LIMIT 1;
    RAISE EXCEPTION 'Player read question answer keys';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.profiles SET avatar_url='data:image/svg+xml;base64,PHN2Zz4=' WHERE id=auth.uid();
    RAISE EXCEPTION 'Player stored an SVG avatar';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.profiles SET avatar_url='data:image/png;base64,' || repeat('A',1333364) WHERE id=auth.uid();
    RAISE EXCEPTION 'Player stored an oversized avatar';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  IF has_column_privilege(current_user,'public.profiles','is_admin','UPDATE')
    OR has_table_privilege(current_user,'public.user_stats','UPDATE')
    OR has_table_privilege(current_user,'public.xp_transactions','INSERT')
    OR has_table_privilege(current_user,'public.game_rounds','SELECT')
    OR has_table_privilege(current_user,'public.fixed_quest_items','SELECT')
    OR has_function_privilege(current_user,'public.claim_daily_login_reward(uuid)','EXECUTE')
    OR has_function_privilege(current_user,'public.handle_new_profile()','EXECUTE') THEN
    RAISE EXCEPTION 'Untrusted role has protected write or execution access';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public'
      AND tablename IN ('quiz_sessions','matching_sessions','user_answers','xp_transactions')
      AND cmd IN ('INSERT','UPDATE','DELETE','ALL')
  ) THEN RAISE EXCEPTION 'Legacy scoring write policies remain'; END IF;
END $test$;
SELECT set_config('request.jwt.claim.sub','31000000-0000-4000-8000-000000000002',true);
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id='31000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'Account B cannot read own profile or sees account A';
  END IF;
END $test$;
SELECT set_config('request.jwt.claim.sub','31000000-0000-4000-8000-000000000003',true);
DO $test$
BEGIN
  IF NOT public.is_admin() OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id='31000000-0000-4000-8000-000000000001'
  ) THEN RAISE EXCEPTION 'Authorized administrator cannot read profiles'; END IF;
END $test$;
RESET ROLE;
DO $test$
BEGIN
  IF (SELECT display_name FROM public.profiles WHERE id='31000000-0000-4000-8000-000000000002') IS NOT NULL THEN
    RAISE EXCEPTION 'Denied update changed account B';
  END IF;
END $test$;
ROLLBACK;

-- Internal legacy definers cannot be invoked by a player and cannot resolve
-- caller-controlled temporary relations before public tables.
DO $$
DECLARE f record;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE oid='public.update_updated_at_column()'::regprocedure
      AND coalesce(proconfig @> ARRAY['search_path=""'], false)
  ) THEN RAISE EXCEPTION 'Timestamp trigger search path is not pinned'; END IF;
  FOR f IN SELECT p.oid, p.proname, p.proconfig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef
      AND p.proname IN ('award_user_xp', 'check_and_award_achievements', 'update_user_stats_after_quiz')
  LOOP
    IF has_function_privilege('anon', f.oid, 'EXECUTE')
      OR has_function_privilege('authenticated', f.oid, 'EXECUTE')
      OR NOT coalesce(f.proconfig @> ARRAY['search_path=pg_catalog, public, pg_temp'], false) THEN
      RAISE EXCEPTION 'Unsafe legacy function: %', f.proname;
    END IF;
  END LOOP;
END $$;
