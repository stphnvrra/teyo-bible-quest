-- The runner supplies the reviewed manifest as a psql variable.
BEGIN;
CREATE TEMP TABLE review_fixture AS
SELECT r.*,gen_random_uuid() AS source_id
FROM jsonb_to_recordset(:'review'::jsonb) AS r(
  level integer,position integer,l text,r text,reference text,explanation text,"newRight" text
);
INSERT INTO auth.users(id,email) VALUES ('30000000-0000-4000-8000-000000000003','matching-review@example.invalid');
INSERT INTO public.profiles(id,username) VALUES ('30000000-0000-4000-8000-000000000003','matching_review_test');
INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,match_pairs,explanation,scripture_reference,review_status)
SELECT source_id,'match_pairs','new','John','fixture','easy','Fixture ' || level || '/' || position,
  jsonb_build_array(jsonb_build_object('left',l,'right',r)),'Old group explanation','John 1','approved'
FROM review_fixture;
INSERT INTO public.fixed_quest_levels(mode,level) SELECT DISTINCT 'matching',level FROM review_fixture;
INSERT INTO public.fixed_quest_items(mode,level,position,source_question_id,source_pair_index,content_key,content)
SELECT 'matching',level,position,source_id,1,'fixture:' || source_id,
  jsonb_build_object('left',l,'right',r,'reference','John 1','explanation','Old group explanation')
FROM review_fixture;
INSERT INTO public.game_rounds(session_id,user_id,kind,payload)
VALUES ('30000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000003','matching',
  '[{"left":"Old","right":"Old","reference":"John 1","explanation":"Old group explanation"}]');

\ir ../migrations/20270102043332_review_matching_feedback.sql

DO $$
DECLARE board jsonb;
BEGIN
  IF (SELECT count(*) FROM review_fixture f JOIN public.fixed_quest_items i
    ON i.mode='matching' AND i.level=f.level AND i.position=f.position
    JOIN public.questions q ON q.id=i.source_question_id
    WHERE i.content->>'right'=coalesce(f."newRight",f.r)
      AND i.content->>'reference'=f.reference AND i.content->>'explanation'=f.explanation
      AND q.match_pairs->0->>'reference'=f.reference AND q.match_pairs->0->>'explanation'=f.explanation
      AND q.match_pairs->0->>'right'=coalesce(f."newRight",f.r)) <> 114 THEN
    RAISE EXCEPTION 'Pair-specific feedback was not synchronized';
  END IF;
  IF EXISTS (SELECT 1 FROM public.fixed_quest_levels WHERE mode='matching' AND assignment_version<>2) THEN
    RAISE EXCEPTION 'Matching assignment versions were not updated';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.game_rounds WHERE session_id='30000000-0000-4000-8000-000000000004'
    AND payload->0->>'explanation'='Old group explanation') THEN
    RAISE EXCEPTION 'An existing matching round was changed';
  END IF;
  board := public.quest_start('30000000-0000-4000-8000-000000000003','{"kind":"matching","level":1}');
  IF NOT EXISTS (SELECT 1 FROM public.game_rounds
    WHERE session_id=(board->>'sessionId')::uuid
      AND payload->0->>'reference'='Daniel 6:10'
      AND payload->0->>'explanation'='Daniel continues praying faithfully in exile despite the decree.') THEN
    RAISE EXCEPTION 'A new matching round did not receive the reviewed feedback';
  END IF;
END $$;
ROLLBACK;
