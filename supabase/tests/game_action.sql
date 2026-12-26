-- Run against a disposable database with migrations applied, as the database owner.
-- All fixtures and changes are rolled back.
BEGIN;
DO $$
DECLARE
  u uuid := gen_random_uuid();
  other_user uuid := gen_random_uuid();
  qid uuid := gen_random_uuid();
  sid uuid;
  mid uuid;
  left_id text := gen_random_uuid()::text;
  right_id text := gen_random_uuid()::text;
  payload jsonb;
  result jsonb;
  before_xp integer;
  after_xp integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,u::text || '@example.invalid'),(other_user,other_user::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES(u,'test_' || left(u::text,12)),(other_user,'test_' || left(other_user::text,12));
  INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
    VALUES(qid,'multiple_choice','old','Genesis','test','easy','Test question',
      '[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Explanation','Genesis 1:1','approved');
  payload := jsonb_build_array(jsonb_build_object('id',qid,'type','multiple_choice',
    'options','[{"id":"a"},{"id":"b"}]'::jsonb,'correct_option_id','a',
    'explanation','Explanation','scripture_reference','Genesis 1:1'));
  result := public.game_action(u,'start',jsonb_build_object('kind','quiz','mode','quiz','payload',payload));
  sid := (result->>'sessionId')::uuid;
  BEGIN
    PERFORM public.game_action(other_user,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',qid,'selectedOptionId','a'));
    RAISE EXCEPTION 'Cross-user access was accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'ROUND_NOT_FOUND' THEN RAISE; END IF;
  END;
  result := public.game_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',qid,'selectedOptionId','a'));
  IF NOT (result->>'isCorrect')::boolean THEN RAISE EXCEPTION 'Correct answer rejected'; END IF;
  SELECT total_xp INTO before_xp FROM public.user_stats WHERE user_id=u;
  PERFORM public.game_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',qid,'selectedOptionId','a'));
  SELECT total_xp INTO after_xp FROM public.user_stats WHERE user_id=u;
  IF before_xp <> after_xp THEN RAISE EXCEPTION 'Duplicate answer awarded XP'; END IF;
  result := public.game_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  IF NOT (result->>'completed')::boolean THEN RAISE EXCEPTION 'Quiz completion failed'; END IF;
  SELECT total_xp INTO before_xp FROM public.user_stats WHERE user_id=u;
  PERFORM public.game_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  SELECT total_xp INTO after_xp FROM public.user_stats WHERE user_id=u;
  IF before_xp <> after_xp THEN RAISE EXCEPTION 'Duplicate completion awarded XP'; END IF;
  payload := jsonb_build_array(
    jsonb_build_object('leftId',left_id,'rightId',right_id),
    jsonb_build_object('leftId','left2','rightId','right2'),
    jsonb_build_object('leftId','left3','rightId','right3'));
  result := public.game_action(u,'start',jsonb_build_object('kind','matching','payload',payload));
  mid := (result->>'sessionId')::uuid;
  result := public.game_action(u,'answer',jsonb_build_object('kind','matching','sessionId',mid,'leftId',left_id,'rightId','right2'));
  IF (result->>'matched')::boolean THEN RAISE EXCEPTION 'Incorrect pair accepted'; END IF;
  PERFORM public.game_action(u,'answer',jsonb_build_object('kind','matching','sessionId',mid,'leftId',left_id,'rightId',right_id));
  SELECT total_xp INTO before_xp FROM public.user_stats WHERE user_id=u;
  PERFORM public.game_action(u,'answer',jsonb_build_object('kind','matching','sessionId',mid,'leftId',left_id,'rightId',right_id));
  SELECT total_xp INTO after_xp FROM public.user_stats WHERE user_id=u;
  IF before_xp <> after_xp THEN RAISE EXCEPTION 'Duplicate match awarded XP'; END IF;
  BEGIN
    PERFORM public.game_action(u,'complete',jsonb_build_object('kind','matching','sessionId',mid));
    RAISE EXCEPTION 'Incomplete match accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'ROUND_INCOMPLETE' THEN RAISE; END IF;
  END;
END $$;
ROLLBACK;
