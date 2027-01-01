-- Verify published levels above the original five-level limit.
BEGIN;
DO $test$
DECLARE
  u uuid := gen_random_uuid();
  round_data jsonb;
  item jsonb;
  result jsonb;
  sid uuid;
  i integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES (u,u::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES (u,'high_' || left(u::text,12));
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
    SELECT 'multiple_choice','old','Genesis','fixture','easy','High question ' || n,
      '[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Explanation','Genesis 1','approved'
    FROM generate_series(1,110) n;
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,match_pairs,explanation,scripture_reference,review_status)
    SELECT 'match_pairs','old','Genesis','fixture','easy','High board ' || n,
      (SELECT jsonb_agg(jsonb_build_object('left','Person ' || k,'right','Event ' || k) ORDER BY k)
       FROM generate_series((n-1)*3+1,n*3) k),'Explanation','Genesis 1','approved'
    FROM generate_series(1,22) n;
  PERFORM public.assign_fixed_quest_levels();
  INSERT INTO public.quest_progress(user_id,mode,level,passed,best_score)
    SELECT u,m.mode,n,true,100 FROM (VALUES ('quiz'),('matching')) m(mode),generate_series(1,9) n;
  FOREACH i IN ARRAY ARRAY[1,2] LOOP
    IF i=1 THEN
      round_data := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":10}');
    ELSE
      round_data := public.quest_start(u,'{"kind":"matching","level":10}');
    END IF;
    sid := (round_data->>'sessionId')::uuid;
    IF (round_data->>'level')::integer <> 10 OR jsonb_array_length(round_data->'payload') <> (CASE WHEN i=1 THEN 10 ELSE 6 END) THEN
      RAISE EXCEPTION 'High level content incorrect';
    END IF;
    IF (public.quest_resume(u,sid)->>'level')::integer <> 10 THEN RAISE EXCEPTION 'High level resume incorrect'; END IF;
    FOR item IN SELECT value FROM jsonb_array_elements(round_data->'payload') LOOP
      IF i=1 THEN
        PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',item->>'id','selectedOptionId','a'));
      ELSE
        PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'leftId',item->>'leftId','rightId',item->>'rightId','submissionId',gen_random_uuid(),'kind','matching'));
      END IF;
    END LOOP;
    result := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
    IF NOT (result->>'passed')::boolean OR (result->>'nextLevel')::integer <> 11 THEN RAISE EXCEPTION 'High level unlock failed: %',result; END IF;
  END LOOP;
END $test$;
ROLLBACK;
