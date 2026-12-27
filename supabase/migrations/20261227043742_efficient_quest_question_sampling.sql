-- Select a bounded window in UUID order, wrapping at the end of the bank.
-- Sample within a bounded window to vary combinations without sorting the bank.
-- Daily challenges use a stable date-derived pivot and ordering. Saved rounds keep their
-- original payload and are unaffected by subsequent changes to the bank.
CREATE INDEX IF NOT EXISTS questions_quest_difficulty_id_idx
  ON public.questions (difficulty, id)
  WHERE review_status = 'approved' AND type IN ('multiple_choice', 'true_false', 'fill_blank');
CREATE INDEX IF NOT EXISTS questions_quest_topic_id_idx
  ON public.questions (topic, id)
  WHERE review_status = 'approved' AND type IN ('multiple_choice', 'true_false', 'fill_blank');
CREATE INDEX IF NOT EXISTS questions_matching_difficulty_id_idx
  ON public.questions (difficulty, id)
  WHERE review_status = 'approved' AND type = 'match_pairs';
CREATE INDEX IF NOT EXISTS questions_matching_topic_id_idx
  ON public.questions (topic, id)
  WHERE review_status = 'approved' AND type = 'match_pairs';

CREATE OR REPLACE FUNCTION public.select_quest_questions(
  p_user_id uuid, p_mode text, p_topic text, p_difficulty text, p_count integer, p_day text
) RETURNS SETOF public.questions
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  pivot uuid;
  take_count integer := greatest(1, least(coalesce(p_count, 10), 50));
  candidate_count integer := greatest(128, take_count * 8);
BEGIN
  IF p_user_id IS NULL OR p_mode IS NULL OR p_mode NOT IN ('quiz', 'daily_challenge', 'practice_mistakes') THEN
    RETURN;
  END IF;

  -- Mistakes are player-specific and usually small. Randomize that subset.
  IF p_mode = 'practice_mistakes' THEN
    RETURN QUERY
      SELECT q.* FROM public.questions q
      WHERE q.review_status = 'approved' AND q.type IN ('multiple_choice', 'true_false', 'fill_blank')
        AND (nullif(p_topic, '') IS NULL OR q.topic = p_topic)
        AND (nullif(p_difficulty, '') IS NULL OR q.difficulty = p_difficulty)
        AND ((q.type = 'fill_blank' AND q.fill_blank_options IS NOT NULL AND q.correct_fill_blank_index IS NOT NULL)
          OR (q.type <> 'fill_blank' AND q.options IS NOT NULL AND q.correct_option_id IS NOT NULL))
        AND EXISTS (SELECT 1 FROM public.user_answers a
          WHERE a.user_id = p_user_id AND a.question_id = q.id AND NOT a.is_correct)
      ORDER BY random() LIMIT take_count;
    RETURN;
  END IF;

  pivot := CASE WHEN p_mode = 'daily_challenge'
    THEN md5(coalesce(p_day, ''))::uuid ELSE gen_random_uuid() END;

  RETURN QUERY
    WITH eligible AS NOT MATERIALIZED (
      SELECT q.id FROM public.questions q
      WHERE q.review_status = 'approved' AND q.type IN ('multiple_choice', 'true_false', 'fill_blank')
        AND (nullif(p_topic, '') IS NULL OR q.topic = p_topic)
        AND (nullif(p_difficulty, '') IS NULL OR q.difficulty = p_difficulty)
        AND ((q.type = 'fill_blank' AND q.fill_blank_options IS NOT NULL AND q.correct_fill_blank_index IS NOT NULL)
          OR (q.type <> 'fill_blank' AND q.options IS NOT NULL AND q.correct_option_id IS NOT NULL))
    ), first_ids AS MATERIALIZED (
      SELECT id FROM eligible WHERE id >= pivot ORDER BY id LIMIT candidate_count
    ), wrapped_ids AS (
      SELECT id FROM eligible WHERE id < pivot ORDER BY id
      LIMIT (SELECT candidate_count - count(*)::integer FROM first_ids)
    ), chosen AS (
      SELECT id, 0 AS segment FROM first_ids
      UNION ALL SELECT id, 1 AS segment FROM wrapped_ids
    )
    SELECT q.* FROM chosen c JOIN public.questions q ON q.id = c.id
    ORDER BY CASE WHEN p_mode = 'daily_challenge'
      THEN md5(coalesce(p_day, '') || c.id::text) ELSE random()::text END
    LIMIT take_count;
END $$;
REVOKE ALL ON FUNCTION public.select_quest_questions(uuid,text,text,text,integer,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.select_quest_questions(uuid,text,text,text,integer,text) TO service_role;
