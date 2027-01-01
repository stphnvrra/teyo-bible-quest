-- Disposable local cluster only. All rows and test grants roll back.
BEGIN;
INSERT INTO auth.users(id,email) VALUES
  ('10000000-0000-4000-8000-000000000001','rls-a@example.invalid'),
  ('10000000-0000-4000-8000-000000000002','rls-b@example.invalid');
INSERT INTO public.profiles(id,username) VALUES
  ('10000000-0000-4000-8000-000000000001','rls_test_a'),
  ('10000000-0000-4000-8000-000000000002','rls_test_b');
GRANT SELECT ON public.profiles, public.user_stats TO authenticated;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid()) THEN
    RAISE EXCEPTION 'Own profile unavailable';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id='10000000-0000-4000-8000-000000000002')
    OR EXISTS (SELECT 1 FROM public.user_stats WHERE user_id='10000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'Another account is visible';
  END IF;
  IF has_table_privilege(current_user,'public.user_stats','UPDATE')
    OR has_table_privilege(current_user,'public.quest_progress','UPDATE')
    OR has_table_privilege(current_user,'public.game_rounds','SELECT')
    OR has_function_privilege(current_user,'public.quest_start(uuid,jsonb)','EXECUTE')
    OR has_function_privilege(current_user,'public.quest_resume(uuid,uuid)','EXECUTE')
    OR has_function_privilege(current_user,'public.quest_action(uuid,text,jsonb)','EXECUTE')
    OR EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname='award_user_xp'
        AND has_function_privilege(current_user,p.oid,'EXECUTE')) THEN
    RAISE EXCEPTION 'Untrusted role can access protected game operations';
  END IF;
END $test$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id='10000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'Account switch did not isolate profiles';
  END IF;
END $test$;
ROLLBACK;
