-- Run only in the disposable database created by test-import-postgres.ts.
-- The four imported rows are actual reviewed exports.
BEGIN;
DO $$
DECLARE
  u uuid := gen_random_uuid();
  quiz_payload jsonb;
  pairs_payload jsonb := '[]';
  board jsonb;
  pair jsonb;
  q jsonb;
  result jsonb;
  saved jsonb;
  sid uuid;
  i integer;
  xp_before integer;
  xp_after integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,u::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES(u,'sample_' || left(u::text,12));
  SELECT jsonb_agg(to_jsonb(sample) ORDER BY sample.type) INTO quiz_payload
    FROM public.questions sample WHERE sample.type IN ('multiple_choice','true_false','fill_blank');
  IF jsonb_array_length(quiz_payload) <> 3 THEN RAISE EXCEPTION 'Missing quiz samples'; END IF;
  result := public.quest_start(u,jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',quiz_payload));
  sid := (result->>'sessionId')::uuid;
  FOR i IN 0..2 LOOP
    q := quiz_payload->i;
    result := public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,
      'questionId',q->>'id','selectedOptionId',coalesce(q->>'correct_option_id',q->>'correct_fill_blank_index')));
    IF (result->>'isCorrect')::boolean IS DISTINCT FROM true OR result->>'explanation' IS DISTINCT FROM q->>'explanation'
      OR result->>'scriptureReference' IS DISTINCT FROM q->>'scripture_reference'
      THEN RAISE EXCEPTION 'Quiz sample feedback failed'; END IF;
    IF i=0 THEN
      saved := public.quest_resume(u,sid);
      IF saved->'payload' <> quiz_payload OR (SELECT count(*) FROM jsonb_object_keys(saved->'progress')) <> 1
        THEN RAISE EXCEPTION 'Quiz sample resume failed'; END IF;
    END IF;
  END LOOP;
  result := public.quest_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  IF (result->>'passed')::boolean IS DISTINCT FROM true OR (result->>'nextLevel')::integer IS DISTINCT FROM 2
    THEN RAISE EXCEPTION 'Quiz sample did not unlock next level'; END IF;
  SELECT total_xp INTO xp_before FROM public.user_stats WHERE user_id=u;
  PERFORM public.quest_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  SELECT total_xp INTO xp_after FROM public.user_stats WHERE user_id=u;
  IF xp_before <> xp_after THEN RAISE EXCEPTION 'Quiz completion duplicated XP'; END IF;

  SELECT match_pairs INTO board FROM public.questions WHERE type='match_pairs' LIMIT 1;
  IF jsonb_array_length(board) <> 6 THEN RAISE EXCEPTION 'Missing six-pair sample'; END IF;
  FOR pair IN SELECT value FROM jsonb_array_elements(board) LOOP
    pairs_payload := pairs_payload || jsonb_build_array(pair || jsonb_build_object(
      'leftId',gen_random_uuid(),'rightId',gen_random_uuid()));
  END LOOP;
  result := public.quest_start(u,jsonb_build_object('kind','matching','level',1,'payload',pairs_payload));
  sid := (result->>'sessionId')::uuid;
  FOR i IN 0..5 LOOP
    pair := pairs_payload->i;
    result := public.quest_action(u,'answer',jsonb_build_object('kind','matching','sessionId',sid,
      'leftId',pair->>'leftId','rightId',pair->>'rightId'));
    IF (result->>'matched')::boolean IS DISTINCT FROM true OR coalesce(pair->>'explanation','')=''
      OR coalesce(pair->>'reference','')='' THEN RAISE EXCEPTION 'Matching sample failed'; END IF;
    IF i=0 THEN
      saved := public.quest_resume(u,sid);
      IF saved->'progress'->>(pair->>'leftId') IS DISTINCT FROM pair->>'rightId'
        OR jsonb_array_length(saved->'boardOrder') <> 6 THEN RAISE EXCEPTION 'Matching sample resume failed'; END IF;
    END IF;
  END LOOP;
  result := public.quest_action(u,'complete',jsonb_build_object('kind','matching','sessionId',sid));
  IF (result->>'passed')::boolean IS DISTINCT FROM true THEN RAISE EXCEPTION 'Matching sample did not pass'; END IF;
END $$;
ROLLBACK;
