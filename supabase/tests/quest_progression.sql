-- Run as the database owner on a disposable migrated database.
BEGIN;
DO $$
DECLARE
  u uuid := gen_random_uuid();
  other_user uuid := gen_random_uuid();
  ids uuid[] := ARRAY[]::uuid[];
  qid uuid;
  sid uuid;
  payload jsonb := '[]'::jsonb;
  result jsonb;
  before_xp integer;
  after_xp integer;
  i integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,u::text || '@example.invalid'),(other_user,other_user::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES(u,'quest_' || left(u::text,12)),(other_user,'quest_' || left(other_user::text,12));
  FOR i IN 1..10 LOOP
    qid := gen_random_uuid();
    ids := array_append(ids,qid);
    INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
      VALUES(qid,'multiple_choice','old','Genesis','test','easy','Test question',
      '[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Explanation','Genesis 1:1','approved');
    payload := payload || jsonb_build_array(jsonb_build_object('id',qid,'type','multiple_choice',
      'options','[{"id":"a"},{"id":"b"}]'::jsonb,'correct_option_id','a','explanation','Explanation'));
  END LOOP;
  BEGIN
    PERFORM public.game_action(u,'start',jsonb_build_object('kind','quiz','mode','quiz','level',2,'payload',payload));
    RAISE EXCEPTION 'Locked level accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'LEVEL_LOCKED' THEN RAISE; END IF; END;
  result := public.game_action(u,'start',jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',payload));
  sid := (result->>'sessionId')::uuid;
  result := public.game_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',ids[1],'selectedOptionId','b'));
  IF (result->>'xpEarned')::integer <> 0 THEN RAISE EXCEPTION 'Incorrect answer earned XP'; END IF;
  FOR i IN 2..10 LOOP
    result := public.game_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',ids[i],'selectedOptionId','a'));
    IF (result->>'xpEarned')::integer <> 10 THEN RAISE EXCEPTION 'Correct answer missing XP'; END IF;
  END LOOP;
  result := public.game_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  IF NOT (result->>'passed')::boolean OR (result->>'nextLevel')::integer <> 2 THEN RAISE EXCEPTION 'Level did not unlock'; END IF;
  SELECT total_xp INTO before_xp FROM public.user_stats WHERE user_id=u;
  PERFORM public.game_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  SELECT total_xp INTO after_xp FROM public.user_stats WHERE user_id=u;
  IF before_xp <> after_xp THEN RAISE EXCEPTION 'Completion duplicated XP'; END IF;
  result := public.game_action(u,'start',jsonb_build_object('kind','quiz','mode','quiz','level',2,'payload',payload));
  IF (result->>'level')::integer <> 2 THEN RAISE EXCEPTION 'Unlocked level unavailable'; END IF;
  result := public.game_action(u,'start',jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',payload));
  sid := (result->>'sessionId')::uuid;
  result := public.game_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',ids[2],'selectedOptionId','a'));
  IF (result->>'xpEarned')::integer <> 0 THEN RAISE EXCEPTION 'Replay duplicated XP'; END IF;
  FOR i IN 1..10 LOOP
    IF i <> 2 THEN
      PERFORM public.game_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',ids[i],'selectedOptionId','b'));
    END IF;
  END LOOP;
  result := public.game_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  IF (result->>'passed')::boolean OR result->>'nextLevel' IS NOT NULL THEN RAISE EXCEPTION 'Failed level unlocked'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.quest_progress WHERE user_id=u AND mode='quiz' AND level=1 AND passed AND best_score=90 AND attempts=2)
    THEN RAISE EXCEPTION 'Progress was not preserved'; END IF;
  SELECT coalesce(sum(amount),0) INTO after_xp FROM public.quest_rewards WHERE user_id=u;
  SELECT total_xp INTO before_xp FROM public.user_stats WHERE user_id=u;
  IF before_xp <> after_xp THEN RAISE EXCEPTION 'XP ledger does not match balance'; END IF;
  IF has_function_privilege('authenticated','public.select_quest_questions(uuid,text,text,text,integer,text)','EXECUTE')
    OR has_function_privilege('authenticated','public.game_action(uuid,text,jsonb)','EXECUTE')
    THEN RAISE EXCEPTION 'Privileged functions exposed'; END IF;
  IF (SELECT count(*) FROM public.select_quest_questions(u,'quiz','','easy',10,'2026-01-01')) <> 10
    THEN RAISE EXCEPTION 'Question selection failed'; END IF;
  PERFORM set_config('request.jwt.claim.sub',u::text,true);
  result := public.get_quest_leaderboard(100,0,'all_time');
  IF result->'myEntry' IS NULL OR result->'myEntry'='null'::jsonb THEN RAISE EXCEPTION 'Missing current player'; END IF;
  result := public.get_quest_leaderboard(100,0,'weekly');
  IF (result->'myEntry'->>'totalXp')::integer <> before_xp THEN RAISE EXCEPTION 'Weekly XP ledger mismatch'; END IF;
  IF (result->'myEntry') ? 'email' OR (result->'myEntry') ? 'id' THEN RAISE EXCEPTION 'Private fields exposed'; END IF;
END $$;
ROLLBACK;
