-- Run only on a disposable migrated PostgreSQL database. All fixtures roll back.
BEGIN;
DO $test$
DECLARE
  u uuid := gen_random_uuid();
  other_user uuid := gen_random_uuid();
  report jsonb;
  result jsonb;
  first_ids jsonb;
  second_ids jsonb;
  board jsonb;
  feedback jsonb;
  sid uuid;
  q jsonb;
  i integer;
  xp_before integer;
  xp_after integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES (u,u::text || '@example.invalid'),(other_user,other_user::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES (u,'fixed_' || left(u::text,12)),(other_user,'fixed_' || left(other_user::text,12));
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
    SELECT 'multiple_choice',CASE WHEN n%2=0 THEN 'old' ELSE 'new' END,
      CASE WHEN n%2=0 THEN 'Genesis' ELSE 'Matthew' END,'fixture',
      CASE WHEN n%3=0 THEN 'medium' ELSE 'easy' END,'Fixed question ' || n,
      '[{"id":"a","text":"A"},{"id":"b","text":"B"}]'::jsonb,'a','Explanation ' || n,'Genesis 1','approved'
    FROM generate_series(1,47) AS g(n);
  -- One duplicate and one invalid question must not be assigned.
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
    VALUES ('multiple_choice','old','Genesis','fixture','easy','Fixed question 1','[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Duplicate','Genesis 1','approved'),
      ('multiple_choice','old','Genesis','fixture','easy','Invalid question','[{"id":"a","text":"A"}]','missing','Explanation','Genesis 1','approved');
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,match_pairs,explanation,scripture_reference,review_status)
    SELECT 'match_pairs','old','Genesis','fixture','easy','Board ' || g.n,
      (SELECT jsonb_agg(jsonb_build_object('left','Person ' || t.n,'right','Event ' || t.n) ORDER BY t.n)
       FROM generate_series((g.n-1)*3+1,g.n*3) AS t(n)),'Explanation','Genesis 1','approved'
    FROM generate_series(1,9) AS g(n);
  report := public.audit_fixed_quest_levels();
  IF (report->'quiz'->>'eligible')::integer <> 47 OR (report->'quiz'->>'proposedLevels')::integer <> 4
    OR (report->'quiz'->>'reserve')::integer <> 7 OR (report->'matching'->>'eligible')::integer <> 27
    OR (report->'matching'->>'proposedLevels')::integer <> 4 OR (report->'matching'->>'reserve')::integer <> 3 THEN
    RAISE EXCEPTION 'Unexpected dry-run report: %', report;
  END IF;
  IF EXISTS (SELECT 1 FROM public.fixed_quest_levels) THEN RAISE EXCEPTION 'Audit wrote levels'; END IF;
  report := public.assign_fixed_quest_levels();
  IF NOT (report->>'valid')::boolean OR (report->'quiz'->>'publishedLevels')::integer <> 4
    OR (report->'matching'->>'publishedLevels')::integer <> 4 THEN RAISE EXCEPTION 'Assignment invalid: %',report; END IF;
  IF EXISTS (
    SELECT 1 FROM public.fixed_quest_levels l LEFT JOIN public.fixed_quest_items i USING(mode,level)
    GROUP BY l.mode,l.level HAVING count(i.position) <> CASE l.mode WHEN 'quiz' THEN 10 ELSE 6 END
  ) THEN RAISE EXCEPTION 'Incomplete published level'; END IF;
  SELECT jsonb_agg(content ORDER BY position) INTO first_ids FROM public.fixed_quest_items WHERE mode='quiz' AND level=1;
  -- Source edits and a repeated assignment must not change published snapshots.
  UPDATE public.questions SET explanation='Edited source' WHERE id IN
    (SELECT source_question_id FROM public.fixed_quest_items WHERE mode='quiz' AND level=1);
  PERFORM public.assign_fixed_quest_levels();
  SELECT jsonb_agg(content ORDER BY position) INTO second_ids FROM public.fixed_quest_items WHERE mode='quiz' AND level=1;
  IF first_ids IS DISTINCT FROM second_ids THEN RAISE EXCEPTION 'Published content changed'; END IF;
  report := public.validate_fixed_quest_levels();
  IF NOT (report->>'valid')::boolean THEN RAISE EXCEPTION 'Validation failed: %',report; END IF;
  IF has_function_privilege('authenticated','public.assign_fixed_quest_levels()','EXECUTE')
    OR has_table_privilege('authenticated','public.fixed_quest_items','SELECT') THEN
    RAISE EXCEPTION 'Private content exposed';
  END IF;

  BEGIN
    PERFORM public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":2}'::jsonb);
    RAISE EXCEPTION 'Locked level accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'LEVEL_LOCKED' THEN RAISE; END IF; END;
  result := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":1,"payload":[{"id":"forged"}]}'::jsonb);
  sid := (result->>'sessionId')::uuid;
  IF jsonb_array_length(result->'payload') <> 10 THEN RAISE EXCEPTION 'Invalid quiz size'; END IF;
  SELECT jsonb_agg(v->>'id' ORDER BY n) INTO first_ids FROM jsonb_array_elements(result->'payload') WITH ORDINALITY t(v,n);
  FOR i IN 0..9 LOOP
    q := result->'payload'->i;
    PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId',CASE WHEN i<7 THEN 'a' ELSE 'b' END));
    IF i=0 THEN
      feedback := public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId','a'));
      IF (feedback->>'xpEarned')::integer <> 0 THEN RAISE EXCEPTION 'Repeated answer duplicated XP'; END IF;
      BEGIN
        PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId','b'));
        RAISE EXCEPTION 'Stale answer accepted';
      EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'STALE_ANSWER' THEN RAISE; END IF; END;
    END IF;
  END LOOP;
  result := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF (result->>'passed')::boolean THEN RAISE EXCEPTION 'Failed quiz passed'; END IF;
  result := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":1}'::jsonb);
  IF (result->>'sessionId')::uuid = sid THEN RAISE EXCEPTION 'Retry reused attempt'; END IF;
  sid := (result->>'sessionId')::uuid;
  SELECT jsonb_agg(v->>'id' ORDER BY n) INTO second_ids FROM jsonb_array_elements(result->'payload') WITH ORDINALITY t(v,n);
  IF first_ids IS DISTINCT FROM second_ids THEN RAISE EXCEPTION 'Retry changed questions'; END IF;
  FOR i IN 0..9 LOOP
    q := result->'payload'->i;
    feedback := public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId','a'));
    IF (feedback->>'xpEarned')::integer <> (CASE WHEN i<7 THEN 0 ELSE 10 END) THEN
      RAISE EXCEPTION 'Retry awarded incorrect incremental XP: %',feedback;
    END IF;
  END LOOP;
  result := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF NOT (result->>'passed')::boolean OR (result->>'nextLevel')::integer <> 2 THEN RAISE EXCEPTION 'Pass did not unlock: %',result; END IF;
  SELECT total_xp INTO xp_before FROM public.user_stats WHERE user_id=u;
  PERFORM public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  SELECT total_xp INTO xp_after FROM public.user_stats WHERE user_id=u;
  IF xp_before <> xp_after THEN RAISE EXCEPTION 'Completion duplicated XP'; END IF;
  result := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":2}'::jsonb);
  IF (result->>'level')::integer <> 2 THEN RAISE EXCEPTION 'Next level unavailable'; END IF;
  sid := (result->>'sessionId')::uuid;
  FOR i IN 0..9 LOOP
    q := result->'payload'->i;
    PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId','a'));
  END LOOP;
  feedback := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF NOT (feedback->>'passed')::boolean OR (feedback->>'nextLevel')::integer <> 3 THEN
    RAISE EXCEPTION 'Level 3 not unlocked: %',feedback;
  END IF;
  result := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":3}'::jsonb);
  sid := (result->>'sessionId')::uuid;
  SELECT jsonb_agg(v->>'id' ORDER BY n) INTO first_ids FROM jsonb_array_elements(result->'payload') WITH ORDINALITY t(v,n);
  FOR i IN 0..9 LOOP
    q := result->'payload'->i;
    PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId',CASE WHEN i<7 THEN 'a' ELSE 'b' END));
  END LOOP;
  feedback := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF (feedback->>'passed')::boolean THEN RAISE EXCEPTION '7/10 passed'; END IF;
  result := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":3}'::jsonb);
  sid := (result->>'sessionId')::uuid;
  SELECT jsonb_agg(v->>'id' ORDER BY n) INTO second_ids FROM jsonb_array_elements(result->'payload') WITH ORDINALITY t(v,n);
  IF first_ids IS DISTINCT FROM second_ids OR (result->>'level')::integer <> 3 THEN RAISE EXCEPTION 'Level 3 retry changed'; END IF;
  FOR i IN 0..9 LOOP
    q := result->'payload'->i;
    PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q->>'id','selectedOptionId',CASE WHEN i<8 THEN 'a' ELSE 'b' END));
    IF i=2 THEN
      feedback := public.quest_resume(u,sid);
      IF (feedback->>'level')::integer <> 3 OR (SELECT count(*) FROM jsonb_object_keys(feedback->'progress')) <> 3 THEN
        RAISE EXCEPTION 'Level 3 resume lost progress';
      END IF;
      feedback := public.quest_overview(u);
      IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(feedback->'modes') m WHERE m->>'mode'='quiz' AND (m->>'level')::integer=3)
        OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(feedback->'attempts') a WHERE a->>'sessionId'=sid::text AND (a->>'level')::integer=3) THEN
        RAISE EXCEPTION 'Home and active level disagree';
      END IF;
    END IF;
  END LOOP;
  feedback := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF NOT (feedback->>'passed')::boolean OR (feedback->>'nextLevel')::integer <> 4 THEN RAISE EXCEPTION '8/10 did not unlock level 4'; END IF;
  result := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":4}'::jsonb);
  IF (result->>'level')::integer <> 4 THEN RAISE EXCEPTION 'Level 4 start failed'; END IF;

  result := public.quest_start(u,'{"kind":"matching","level":1}'::jsonb);
  sid := (result->>'sessionId')::uuid;
  board := result->'boardOrder';
  SELECT jsonb_agg(v->'left' || jsonb_build_array(v->'right') ORDER BY n) INTO first_ids
    FROM jsonb_array_elements(result->'payload') WITH ORDINALITY t(v,n);
  IF jsonb_array_length(result->'payload') <> 6 THEN RAISE EXCEPTION 'Invalid board size'; END IF;
  q := result->'payload'->0;
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'leftId',q->>'leftId','rightId',q->>'rightId','submissionId',gen_random_uuid(),'kind','matching'));
  result := public.quest_resume(u,sid);
  IF result->'boardOrder' IS DISTINCT FROM board OR NOT (result->'progress' ? (q->>'leftId')) THEN
    RAISE EXCEPTION 'Board resume changed';
  END IF;
  BEGIN
    PERFORM public.quest_resume(other_user,sid);
    RAISE EXCEPTION 'Other user resumed attempt';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'ROUND_NOT_FOUND' THEN RAISE; END IF; END;
  FOR i IN 1..5 LOOP
    q := result->'payload'->i;
    PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'leftId',q->>'leftId','rightId',q->>'rightId','submissionId',gen_random_uuid(),'kind','matching'));
  END LOOP;
  result := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF NOT (result->>'passed')::boolean OR (result->>'nextLevel')::integer <> 2 THEN RAISE EXCEPTION 'Match pass failed: %',result; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.quest_progress WHERE user_id=u AND mode='quiz' AND level=1 AND passed)
    OR NOT EXISTS (SELECT 1 FROM public.quest_progress WHERE user_id=u AND mode='matching' AND level=1 AND passed) THEN
    RAISE EXCEPTION 'Independent progression missing';
  END IF;
  result := public.quest_start(u,'{"kind":"matching","level":1}'::jsonb);
  sid := (result->>'sessionId')::uuid;
  SELECT jsonb_agg(v->'left' || jsonb_build_array(v->'right') ORDER BY n) INTO second_ids
    FROM jsonb_array_elements(result->'payload') WITH ORDINALITY t(v,n);
  IF first_ids IS DISTINCT FROM second_ids THEN RAISE EXCEPTION 'Matching replay changed relationships'; END IF;
  FOR i IN 0..5 LOOP
    q := result->'payload'->i;
    feedback := public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'leftId',q->>'leftId','rightId',q->>'rightId','submissionId',gen_random_uuid(),'kind','matching'));
    IF (feedback->>'xpEarned')::integer <> 0 THEN RAISE EXCEPTION 'Matching replay duplicated XP'; END IF;
  END LOOP;
  -- An older replay must not replace the unlocked mode's Home action.
  FOR i IN 2..3 LOOP
    result := public.quest_start(u,jsonb_build_object('kind','matching','level',i));
    sid := (result->>'sessionId')::uuid;
    q := result->'payload'->0;
    PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'leftId',q->>'leftId','rightId',q->>'rightId','submissionId',gen_random_uuid(),'kind','matching'));
    feedback := public.quest_resume(u,sid);
    IF (feedback->>'level')::integer <> i OR NOT (feedback->'progress' ? (q->>'leftId')) THEN
      RAISE EXCEPTION 'Matching resume lost level or pair';
    END IF;
    IF i=3 THEN
      feedback := public.quest_overview(u);
      IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(feedback->'modes') m WHERE m->>'mode'='matching' AND (m->>'level')::integer=3)
        OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(feedback->'modes') m WHERE m->>'mode'='quiz' AND (m->>'level')::integer=4)
        OR EXISTS (SELECT 1 FROM jsonb_array_elements(feedback->'attempts') a WHERE a->>'mode'='matching' AND (a->>'level')::integer<>3) THEN
        RAISE EXCEPTION 'Independent Home levels or stale matching attempts incorrect';
      END IF;
    END IF;
    FOR q IN SELECT value FROM jsonb_array_elements(result->'payload') LOOP
      PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'leftId',q->>'leftId','rightId',q->>'rightId','submissionId',gen_random_uuid(),'kind','matching'));
    END LOOP;
    feedback := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
    IF NOT (feedback->>'passed')::boolean OR (feedback->>'nextLevel')::integer <> i+1 THEN
      RAISE EXCEPTION 'Matching unlock failed';
    END IF;
  END LOOP;
END $test$;
ROLLBACK;
