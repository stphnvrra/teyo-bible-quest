-- Synthetic data for the disposable local QA cluster only.
INSERT INTO auth.users(id,email)
SELECT md5('qa-player-' || n)::uuid, 'qa' || lpad(n::text,2,'0') || '@biblequest.local'
FROM generate_series(1,40) n;
INSERT INTO public.profiles(id,username,display_name,email)
SELECT md5('qa-player-' || n)::uuid, 'qa' || lpad(n::text,2,'0'), 'QA Player ' || n,
  'qa' || lpad(n::text,2,'0') || '@biblequest.local'
FROM generate_series(1,40) n;
INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
SELECT 'multiple_choice','old','Genesis','fixture','easy','QA question ' || n,
  '[{"id":"a","text":"Answer A"},{"id":"b","text":"Answer B"}]'::jsonb,
  'a','Synthetic explanation','Genesis 1','approved'
FROM generate_series(1,20) n;
INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,match_pairs,explanation,scripture_reference,review_status)
SELECT 'match_pairs','old','Genesis','fixture','easy','QA board ' || n,
  (SELECT jsonb_agg(jsonb_build_object('left','Person ' || k,'right','Event ' || k) ORDER BY k)
   FROM generate_series((n-1)*3+1,n*3) k),
  'Synthetic explanation','Genesis 1','approved'
FROM generate_series(1,2) n;
SELECT public.assign_fixed_quest_levels();
-- Give player 9 a mistake for the practice workflow.
DO $$
DECLARE u uuid := md5('qa-player-9')::uuid; round_data jsonb;
BEGIN
  round_data := public.quest_start(u,'{"kind":"quiz","mode":"quiz","level":1}');
  PERFORM public.quest_action(u,'answer',jsonb_build_object(
    'sessionId',round_data->>'sessionId','questionId',round_data->'payload'->0->>'id','selectedOptionId','b'));
END $$;
