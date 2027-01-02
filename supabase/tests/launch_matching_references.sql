BEGIN;
CREATE TEMP TABLE reference_fixture AS
SELECT *, gen_random_uuid() AS source_id FROM (VALUES
  (10, 6, '1 Chronicles', 'Genealogies and Temple Worship', '1 Chronicles 1:1-4', '1 Chronicles 23:24-30'),
  (12, 4, 'Genesis', 'Creation and Covenant', 'Genesis 1:1', 'Genesis 1:1; Genesis 17:1-8'),
  (16, 1, 'Esther', 'Saved her people as queen', 'Esther 4:14-16', 'Esther 8:3-8; Esther 9:20-22')
) AS f(level, position, left_text, right_text, old_reference, new_reference);
INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,match_pairs,explanation,scripture_reference,review_status)
SELECT source_id,'match_pairs','old','Genesis','fixture','easy','Fixture ' || level,
  jsonb_build_array(jsonb_build_object('left',left_text,'right',right_text,'reference',old_reference)),
  'Fixture','Genesis 1','approved' FROM reference_fixture;
INSERT INTO public.fixed_quest_levels(mode,level) SELECT 'matching',level FROM reference_fixture;
INSERT INTO public.fixed_quest_items(mode,level,position,source_question_id,source_pair_index,content_key,content)
SELECT 'matching',level,position,source_id,1,'fixture:' || source_id,
  jsonb_build_object('left',left_text,'right',right_text,'reference',old_reference)
FROM reference_fixture;
INSERT INTO auth.users(id,email) VALUES ('30000000-0000-4000-8000-000000000007','references@example.invalid');
INSERT INTO public.profiles(id,username) VALUES ('30000000-0000-4000-8000-000000000007','references_test');
INSERT INTO public.game_rounds(session_id,user_id,kind,payload)
VALUES ('30000000-0000-4000-8000-000000000008','30000000-0000-4000-8000-000000000007','matching',
  '[{"reference":"Esther 4:14-16"}]');

\ir ../migrations/20270102054608_refine_launch_matching_references.sql

DO $$
BEGIN
  IF (SELECT count(*) FROM reference_fixture f
    JOIN public.fixed_quest_items i ON i.mode='matching' AND i.level=f.level AND i.position=f.position
    JOIN public.questions q ON q.id=f.source_id
    JOIN public.fixed_quest_levels l ON l.mode='matching' AND l.level=f.level
    WHERE i.content->>'reference'=f.new_reference AND q.match_pairs->0->>'reference'=f.new_reference
      AND i.content->>'explanation'=q.match_pairs->0->>'explanation'
      AND i.content->>'right'=f.right_text AND l.assignment_version=2) <> 3 THEN
    RAISE EXCEPTION 'Reference corrections did not synchronize';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.game_rounds
    WHERE session_id='30000000-0000-4000-8000-000000000008' AND payload->0->>'reference'='Esther 4:14-16') THEN
    RAISE EXCEPTION 'Existing round was changed';
  END IF;
END $$;
ROLLBACK;
