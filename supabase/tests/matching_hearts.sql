-- Run in a disposable migrated database. All fixtures roll back.
BEGIN;
DO $test$
DECLARE
  u uuid := gen_random_uuid();
  sid uuid;
  board jsonb;
  a jsonb;
  b jsonb;
  response jsonb;
  request jsonb;
  i integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,u::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES(u,'hearts_' || left(u::text,12));
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,match_pairs,explanation,scripture_reference,review_status)
    SELECT 'match_pairs','old','Genesis','fixture','easy','Heart board ' || g.n,
      (SELECT jsonb_agg(jsonb_build_object('left','Person ' || t.n,'right','Event ' || t.n) ORDER BY t.n)
       FROM generate_series((g.n-1)*3+1,g.n*3) AS t(n)),'Explanation','Genesis 1','approved'
    FROM generate_series(1,5) AS g(n);
  PERFORM public.assign_fixed_quest_levels();
  board := public.quest_start(u,'{"kind":"matching","level":1}');
  sid := (board->>'sessionId')::uuid;
  IF (board->>'heartsRemaining')::integer <> 5 THEN RAISE EXCEPTION 'New board lacks five hearts'; END IF;
  a := board->'payload'->0; b := board->'payload'->1;
  FOR i IN 1..5 LOOP
    request := jsonb_build_object('kind','matching','sessionId',sid,'leftId',a->>'leftId',
      'rightId',b->>'rightId','submissionId',gen_random_uuid());
    response := public.quest_action(u,'answer',request);
    IF (response->>'heartsRemaining')::integer <> 5-i OR (response->>'matched')::boolean THEN
      RAISE EXCEPTION 'Incorrect heart count: %',response;
    END IF;
    IF public.quest_action(u,'answer',request) IS DISTINCT FROM response THEN RAISE EXCEPTION 'Retry changed response'; END IF;
    IF i<5 AND (public.quest_resume(u,sid)->>'heartsRemaining')::integer <> 5-i THEN RAISE EXCEPTION 'Resume lost hearts'; END IF;
  END LOOP;
  IF NOT (response->>'failed')::boolean OR (response->'result'->>'passed')::boolean THEN RAISE EXCEPTION 'Failure not recorded'; END IF;
  IF EXISTS(SELECT 1 FROM public.quest_progress WHERE user_id=u AND mode='matching' AND passed) THEN RAISE EXCEPTION 'Failure unlocked level'; END IF;
  BEGIN
    PERFORM public.quest_action(u,'answer',jsonb_build_object('kind','matching','sessionId',sid,
      'leftId',a->>'leftId','rightId',a->>'rightId','submissionId',gen_random_uuid()));
    RAISE EXCEPTION 'Finished round accepted answer';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'ROUND_FINISHED' THEN RAISE; END IF; END;
  board := public.quest_start(u,'{"kind":"matching","level":1}');
  IF (board->>'sessionId')::uuid=sid OR (board->>'heartsRemaining')::integer<>5 THEN RAISE EXCEPTION 'Retry did not reset hearts'; END IF;
  sid := (board->>'sessionId')::uuid;
  a := board->'payload'->0; b := board->'payload'->1;
  -- Older clients may omit the submission ID while a deployment rolls out.
  response := public.quest_action(u,'answer',jsonb_build_object('kind','matching','sessionId',sid,
    'leftId',a->>'leftId','rightId',b->>'rightId'));
  IF (response->>'heartsRemaining')::integer<>4 THEN RAISE EXCEPTION 'Legacy mismatch was not counted'; END IF;
  FOR i IN 0..5 LOOP
    a := board->'payload'->i;
    response := public.quest_action(u,'answer',jsonb_build_object('kind','matching','sessionId',sid,
      'leftId',a->>'leftId','rightId',a->>'rightId','submissionId',gen_random_uuid()));
    IF (response->>'heartsRemaining')::integer<>4 THEN RAISE EXCEPTION 'Correct match lost a heart'; END IF;
  END LOOP;
  response := public.quest_action(u,'complete',jsonb_build_object('kind','matching','sessionId',sid));
  IF NOT (response->>'passed')::boolean THEN RAISE EXCEPTION 'Perfect board did not pass'; END IF;
END $test$;
ROLLBACK;
