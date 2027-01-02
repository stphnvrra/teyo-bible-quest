-- Exercise the targeted correction against legacy content and an existing round.
BEGIN;
INSERT INTO auth.users(id,email) VALUES ('30000000-0000-4000-8000-000000000001','correction@example.invalid');
INSERT INTO public.profiles(id,username) VALUES ('30000000-0000-4000-8000-000000000001','correction_test');
INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
VALUES
  ('0d0974ee-4b1a-483c-963f-c4e85b52ee54','multiple_choice','new','Jude','fixture','easy','What is the doxology?','[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Old explanation','Jude 1:24-25','approved'),
  ('1f9c484d-872c-4222-8319-e4f0d062ca64','multiple_choice','new','Philemon','fixture','easy','Who was Onesimus?','[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Old explanation','Philemon 1:10','approved'),
  ('07666bcb-1e8d-4124-a585-c0e7a5a3911e','multiple_choice','new','Philippians','fixture','easy','What does Paul say about anxiety?','[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Old explanation','Philippians 4:6-7','approved');
INSERT INTO public.fixed_quest_levels(mode,level) VALUES ('quiz',2);
INSERT INTO public.fixed_quest_items(mode,level,position,source_question_id,content_key,content)
SELECT 'quiz',2,row_number() OVER (ORDER BY id)::integer,id,'fixture:' || id,to_jsonb(q)
FROM public.questions q WHERE id IN ('0d0974ee-4b1a-483c-963f-c4e85b52ee54','1f9c484d-872c-4222-8319-e4f0d062ca64','07666bcb-1e8d-4124-a585-c0e7a5a3911e');
INSERT INTO public.game_rounds(session_id,user_id,kind,payload)
SELECT '30000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','quiz',jsonb_agg(content ORDER BY position)
FROM public.fixed_quest_items WHERE mode='quiz' AND level=2;

\ir ../migrations/20270101150300_clarify_launch_quiz_prompts.sql

DO $$
BEGIN
  IF (SELECT count(*) FROM public.fixed_quest_items WHERE mode='quiz' AND level=2
      AND content->>'version'='2' AND content->>'correct_option_id'='a'
      AND jsonb_array_length(content->'options')=4) <> 3 THEN
    RAISE EXCEPTION 'Corrected snapshots are incomplete';
  END IF;
  IF (SELECT assignment_version FROM public.fixed_quest_levels WHERE mode='quiz' AND level=2) <> 2 THEN
    RAISE EXCEPTION 'Assignment version was not updated';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.game_rounds WHERE session_id='30000000-0000-4000-8000-000000000002'
    AND payload->0->>'explanation'='Old explanation') THEN
    RAISE EXCEPTION 'An existing round was changed';
  END IF;
END $$;
ROLLBACK;
