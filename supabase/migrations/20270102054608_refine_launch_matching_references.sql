-- Refine three reviewed references without changing answers or existing rounds.
DO $migration$
DECLARE
  item record;
  fixed public.fixed_quest_items%rowtype;
  pair jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.fixed_quest_items WHERE mode='matching') THEN RETURN; END IF;
  FOR item IN SELECT * FROM (VALUES
    (10, 6, '1 Chronicles', 'Genealogies and Temple Worship', '1 Chronicles 1:1-4',
      '1 Chronicles 23:24-30',
      'Chronicles lists Levite families and describes their service and praise in the Lord’s house.'),
    (12, 4, 'Genesis', 'Creation and Covenant', 'Genesis 1:1',
      'Genesis 1:1; Genesis 17:1-8',
      'Genesis opens with creation and later describes God’s covenant with Abraham.'),
    (16, 1, 'Esther', 'Saved her people as queen', 'Esther 4:14-16',
      'Esther 8:3-8; Esther 9:20-22',
      'Esther petitions the king for her people, and the story describes their deliverance and celebration.')
  ) AS corrections(level, position, left_text, right_text, old_reference, new_reference, explanation)
  LOOP
    SELECT * INTO fixed FROM public.fixed_quest_items
      WHERE mode='matching' AND level=item.level AND position=item.position FOR UPDATE;
    IF NOT FOUND OR fixed.content->>'left' IS DISTINCT FROM item.left_text
      OR fixed.content->>'right' IS DISTINCT FROM item.right_text
      OR fixed.content->>'reference' IS DISTINCT FROM item.old_reference THEN
      RAISE EXCEPTION 'Unexpected matching reference at level %, position %', item.level, item.position;
    END IF;
    SELECT q.match_pairs->(fixed.source_pair_index-1) INTO pair
      FROM public.questions q WHERE q.id=fixed.source_question_id FOR UPDATE;
    IF pair->>'left' IS DISTINCT FROM item.left_text OR pair->>'right' IS DISTINCT FROM item.right_text
      OR pair->>'reference' IS DISTINCT FROM item.old_reference THEN
      RAISE EXCEPTION 'Unexpected source reference at level %, position %', item.level, item.position;
    END IF;
    pair := pair || jsonb_build_object('reference',item.new_reference,'explanation',item.explanation);
    UPDATE public.questions SET match_pairs=jsonb_set(match_pairs,ARRAY[(fixed.source_pair_index-1)::text],pair),
      version=coalesce(version,1)+1 WHERE id=fixed.source_question_id;
    UPDATE public.fixed_quest_items SET content=content || jsonb_build_object(
      'reference',item.new_reference,'explanation',item.explanation)
      WHERE mode='matching' AND level=item.level AND position=item.position;
    UPDATE public.fixed_quest_levels SET assignment_version=assignment_version+1
      WHERE mode='matching' AND level=item.level;
  END LOOP;
END
$migration$;
