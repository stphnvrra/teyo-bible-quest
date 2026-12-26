-- Run against a disposable database with migrations applied. All fixtures roll back.
BEGIN;
DO $$
DECLARE
  u uuid := gen_random_uuid(); other_user uuid := gen_random_uuid();
  payload jsonb; pairs jsonb; r jsonb; saved jsonb; sid uuid; mid uuid; next_id uuid;
  q jsonb; i integer; xp_before integer; xp_after integer; first_id uuid;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,'resume-test@example.invalid'),(other_user,'resume-other@example.invalid');
  INSERT INTO public.profiles(id,username,display_name) VALUES(u,'resume_'||left(u::text,8),'Resume Test'),
    (other_user,'other_'||left(other_user::text,8),'Other Test');
  WITH inserted AS (
    INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference)
    SELECT 'multiple_choice','old','Genesis','resume-test','easy','Test question '||n,
      '[{"id":"a","text":"A"},{"id":"b","text":"B"}]'::jsonb,'a','Explanation','Genesis 1'
      FROM generate_series(1,10) n RETURNING *
  ) SELECT jsonb_agg(to_jsonb(inserted) ORDER BY id) INTO payload FROM inserted;
  r := public.quest_start(u,jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',payload));
  sid := (r->>'sessionId')::uuid;
  IF (public.quest_start(u,jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',payload))->>'sessionId')::uuid <> sid
    THEN RAISE EXCEPTION 'Duplicate start'; END IF;
  BEGIN
    PERFORM public.quest_resume(other_user,sid);
    RAISE EXCEPTION 'Cross-user resume accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'ROUND_NOT_FOUND' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.quest_start(u,jsonb_build_object('kind','quiz','mode','quiz','level',2,'payload',payload));
    RAISE EXCEPTION 'Locked level accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'LEVEL_LOCKED' THEN RAISE; END IF; END;
  FOR i IN 0..4 LOOP
    q := payload->i;
    r := public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,
      'questionId',q->>'id','selectedOptionId',q->>'correct_option_id'));
  END LOOP;
  SELECT total_xp INTO xp_before FROM public.user_stats WHERE user_id=u;
  saved := public.quest_resume(u,sid);
  IF saved->'payload' <> payload OR (SELECT count(*) FROM jsonb_object_keys(saved->'progress')) <> 5
    OR (SELECT count(*) FROM jsonb_object_keys(saved->'selections')) <> 5 THEN RAISE EXCEPTION 'Quiz resume lost state'; END IF;
  q := payload->0;
  r := public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,
    'questionId',q->>'id','selectedOptionId',q->>'correct_option_id'));
  IF (r->>'xpEarned')::integer <> 0 THEN RAISE EXCEPTION 'Duplicate answer rewarded'; END IF;
  BEGIN
    PERFORM public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,
      'questionId',q->>'id','selectedOptionId','different'));
    RAISE EXCEPTION 'Conflicting answer accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'STALE_ANSWER' THEN RAISE; END IF; END;
  SELECT total_xp INTO xp_after FROM public.user_stats WHERE user_id=u;
  IF xp_before <> xp_after THEN RAISE EXCEPTION 'Resume changed XP'; END IF;
  pairs := '[{"leftId":"l1","rightId":"r1","left":"A","right":"B"},{"leftId":"l2","rightId":"r2","left":"C","right":"D"},{"leftId":"l3","rightId":"r3","left":"E","right":"F"}]'::jsonb;
  r := public.quest_start(u,jsonb_build_object('kind','matching','level',1,'payload',pairs));
  mid := (r->>'sessionId')::uuid;
  saved := public.quest_action(u,'answer',jsonb_build_object('kind','matching','sessionId',mid,'leftId','l1','rightId','r1'));
  saved := public.quest_resume(u,mid);
  IF saved->'progress'->>'l1' <> 'r1' OR jsonb_array_length(saved->'boardOrder') <> 3 THEN RAISE EXCEPTION 'Matching resume lost state'; END IF;
  r := public.quest_resume(u,mid);
  IF r->'boardOrder' <> saved->'boardOrder' THEN RAISE EXCEPTION 'Board shuffled on resume'; END IF;
  r := public.quest_overview(u);
  IF r->'attempts'->0->>'sessionId' <> mid::text OR (r->'attempts'->1->>'answered')::integer <> 5
    THEN RAISE EXCEPTION 'Overview incorrect'; END IF;
  FOR i IN 5..9 LOOP
    q := payload->i;
    -- Eight correct answers pass the level.
    IF i < 8 THEN
      r := public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',q->>'id','selectedOptionId',q->>'correct_option_id'));
    ELSE
      r := public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',sid,'questionId',q->>'id',
        'selectedOptionId',(SELECT v->>'id' FROM jsonb_array_elements(q->'options') v WHERE v->>'id' <> q->>'correct_option_id' LIMIT 1)));
    END IF;
  END LOOP;
  r := public.quest_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  IF NOT (r->>'passed')::boolean OR (r->>'nextLevel')::integer <> 2 THEN RAISE EXCEPTION 'Unlock failed'; END IF;
  SELECT total_xp INTO xp_before FROM public.user_stats WHERE user_id=u;
  r := public.quest_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',sid));
  SELECT total_xp INTO xp_after FROM public.user_stats WHERE user_id=u;
  IF xp_before <> xp_after THEN RAISE EXCEPTION 'Completion rewarded twice'; END IF;
  r := public.quest_start(u,jsonb_build_object('kind','quiz','mode','quiz','level',2,'payload',payload));
  next_id := (r->>'sessionId')::uuid;
  IF next_id=sid THEN RAISE EXCEPTION 'Next level reused old round'; END IF;
  IF EXISTS(SELECT 1 FROM public.quest_progress WHERE user_id=u AND mode='matching' AND level=1 AND passed)
    THEN RAISE EXCEPTION 'Modes advanced together'; END IF;
  FOR i IN 0..9 LOOP
    q := payload->i;
    r := public.quest_action(u,'answer',jsonb_build_object('kind','quiz','sessionId',next_id,'questionId',q->>'id',
      'selectedOptionId',(SELECT v->>'id' FROM jsonb_array_elements(q->'options') v WHERE v->>'id' <> q->>'correct_option_id' LIMIT 1)));
  END LOOP;
  r := public.quest_action(u,'complete',jsonb_build_object('kind','quiz','sessionId',next_id));
  IF (r->>'passed')::boolean OR (r->>'nextLevel') IS NOT NULL THEN RAISE EXCEPTION 'Failed level unlocked'; END IF;
  r := public.quest_overview(u);
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(r->'modes') v WHERE v->>'mode'='quiz'
    AND (v->>'level')::integer=2 AND (v->>'lastFailed')::boolean) THEN RAISE EXCEPTION 'Failed level not retained'; END IF;
  IF has_function_privilege('authenticated','public.quest_resume(uuid,uuid)','EXECUTE')
    OR has_function_privilege('anon','public.quest_start(uuid,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Private RPC exposed'; END IF;
END $$;
ROLLBACK;
