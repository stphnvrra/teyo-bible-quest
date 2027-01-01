-- Used only by the disposable cluster runner.
INSERT INTO auth.users(id,email) VALUES ('20000000-0000-4000-8000-000000000001','concurrency@example.invalid');
INSERT INTO public.profiles(id,username) VALUES ('20000000-0000-4000-8000-000000000001','concurrency_test');
INSERT INTO public.fixed_quest_levels(mode,level) VALUES ('quiz',1);
WITH questions AS (
  INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
  SELECT 'multiple_choice','old','Genesis','fixture','easy','Concurrent question ' || n,
    '[{"id":"a","text":"A"},{"id":"b","text":"B"}]'::jsonb,'a','Explanation','Genesis 1','approved'
  FROM generate_series(1,10) n RETURNING *
)
INSERT INTO public.fixed_quest_items(mode,level,position,source_question_id,content_key,content)
SELECT 'quiz',1,row_number() OVER (ORDER BY question_text)::integer,id,'concurrency:' || id,to_jsonb(q)
FROM questions q;
