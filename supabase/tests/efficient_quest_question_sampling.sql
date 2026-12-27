-- Run on a disposable migrated database as the database owner.
BEGIN;
DO $$
DECLARE
  u uuid := gen_random_uuid();
  topic_name text := 'sampling-test-' || gen_random_uuid()::text;
  qid uuid := gen_random_uuid();
  sid uuid := gen_random_uuid();
  daily_a uuid[];
  daily_b uuid[];
  n integer;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(u,u::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES(u,'sample_' || left(u::text,12));
  INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
  VALUES(qid,'multiple_choice','old','Genesis',topic_name,'easy','Sampling fixture',
    '[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Fixture explanation','Genesis 1:1','approved');
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
  SELECT 'multiple_choice','old','Genesis',topic_name,'easy','Sampling fixture ' || i,
    '[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Fixture explanation','Genesis 1:1','approved'
  FROM generate_series(1,12) i;
  INSERT INTO public.quiz_sessions(id,user_id,mode,total_questions) VALUES(sid,u,'quiz',1);
  INSERT INTO public.user_answers(user_id,session_id,question_id,selected_option_id,is_correct)
  VALUES(u,sid,qid,'b',false);

  SELECT count(*) INTO n FROM public.select_quest_questions(u,'quiz',topic_name,'easy',50,NULL);
  IF n <> 13 THEN RAISE EXCEPTION 'Expected 13 eligible questions, got %',n; END IF;
  SELECT count(*) INTO n FROM public.select_quest_questions(u,'quiz',topic_name,'hard',10,NULL);
  IF n <> 0 THEN RAISE EXCEPTION 'Difficulty filter failed'; END IF;
  SELECT array_agg(id) INTO daily_a FROM public.select_quest_questions(u,'daily_challenge',topic_name,'easy',10,'2026-01-01');
  SELECT array_agg(id) INTO daily_b FROM public.select_quest_questions(u,'daily_challenge',topic_name,'easy',10,'2026-01-01');
  IF daily_a IS DISTINCT FROM daily_b OR cardinality(daily_a) <> 10 THEN RAISE EXCEPTION 'Daily selection is unstable'; END IF;
  SELECT count(*) INTO n FROM public.select_quest_questions(u,'practice_mistakes',topic_name,'easy',10,NULL) WHERE id=qid;
  IF n <> 1 THEN RAISE EXCEPTION 'Mistake selection failed'; END IF;
  SELECT count(*) INTO n FROM public.select_quest_questions(NULL,'quiz',topic_name,NULL,10,NULL);
  IF n <> 0 THEN RAISE EXCEPTION 'Missing user accepted'; END IF;
END $$;
ROLLBACK;
