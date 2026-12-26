-- Run as the database owner on a disposable migrated database.
BEGIN;
DO $$
DECLARE
  u uuid := gen_random_uuid();
  payload jsonb;
  old_id uuid;
  completed_id uuid;
  new_id uuid;
  q jsonb;
  result jsonb;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,u::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES(u,'resume_' || left(u::text,10));
  SELECT to_jsonb(qs) INTO q FROM public.questions qs
    WHERE qs.type='multiple_choice' AND qs.correct_option_id IS NOT NULL LIMIT 1;
  IF q IS NULL THEN RAISE EXCEPTION 'A multiple-choice test question is required'; END IF;
  payload := jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',jsonb_build_array(q));
  old_id := (public.quest_start(u,payload)->>'sessionId')::uuid;
  -- Simulate a duplicate created by an older version of the game.
  completed_id := (public.game_action(u,'start',payload)->>'sessionId')::uuid;
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',completed_id,
    'questionId',q->>'id','selectedOptionId',q->>'correct_option_id'));
  result := public.quest_action(u,'complete',jsonb_build_object('sessionId',completed_id));
  IF NOT (result->>'passed')::boolean THEN RAISE EXCEPTION 'Completion failed'; END IF;
  IF public.quest_find(u,'quiz',1) IS NOT NULL THEN RAISE EXCEPTION 'Stale round found'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(public.quest_overview(u)->'attempts') a
    WHERE a->>'sessionId'=old_id::text) THEN RAISE EXCEPTION 'Stale round shown'; END IF;
  BEGIN
    PERFORM public.quest_resume(u,old_id);
    RAISE EXCEPTION 'Stale round resumed';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'ROUND_FINISHED' THEN RAISE; END IF; END;
  -- A deliberate replay after completion remains resumable.
  new_id := (public.quest_start(u,payload)->>'sessionId')::uuid;
  IF new_id IN (old_id,completed_id) OR public.quest_find(u,'quiz',1) <> new_id
    THEN RAISE EXCEPTION 'New replay not resumable'; END IF;
  result := public.quest_start(u,payload || '{"level":2}'::jsonb);
  IF (result->>'level')::integer <> 2 THEN RAISE EXCEPTION 'Next level unavailable'; END IF;
END $$;
ROLLBACK;
