-- Report a newly unlocked level once per committed completion.
CREATE OR REPLACE FUNCTION public.quest_action(p_user_id uuid, p_action text, p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.game_rounds%rowtype; k text; selected text; previous text; answer jsonb; xp integer;
BEGIN
  SELECT * INTO r FROM public.game_rounds WHERE session_id=(p_data->>'sessionId')::uuid AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND OR (p_data ? 'kind' AND r.kind <> p_data->>'kind') THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  IF r.challenge_date IS NOT NULL AND r.challenge_date <> (now() AT TIME ZONE 'UTC')::date
    THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  SELECT coalesce(total_xp,0) INTO xp FROM public.user_stats WHERE user_id=p_user_id;
  IF p_action='complete' AND r.quest_result IS NOT NULL THEN
    answer := (r.quest_result - 'unlockedLevel') || jsonb_build_object('totalXp',coalesce(xp,0),'completionBonus',0,'achievementXp',0,'achievements','[]'::jsonb);
    IF coalesce((answer->>'passed')::boolean,false) AND r.quest_level<5 THEN
      answer := answer || jsonb_build_object('nextLevel',r.quest_level+1);
    END IF;
    RETURN answer;
  END IF;
  IF p_action='answer' THEN
    k := CASE WHEN r.kind='quiz' THEN p_data->>'questionId' ELSE p_data->>'leftId' END;
    IF r.progress ? k THEN
      IF r.kind='quiz' THEN
        SELECT selected_option_id INTO previous FROM public.user_answers
          WHERE session_id=r.session_id AND user_id=p_user_id AND question_id::text=k;
        selected := p_data->>'selectedOptionId';
        IF previous IS DISTINCT FROM selected THEN RAISE EXCEPTION 'STALE_ANSWER'; END IF;
        RETURN (r.progress->k) || jsonb_build_object('xpEarned',0,'totalXp',coalesce(xp,0));
      END IF;
      IF r.progress->>k IS DISTINCT FROM p_data->>'rightId' THEN RAISE EXCEPTION 'STALE_ANSWER'; END IF;
      RETURN jsonb_build_object('matched',true,'xpEarned',0,'totalXp',coalesce(xp,0));
    END IF;
  END IF;
  IF p_action NOT IN ('answer','complete') THEN RAISE EXCEPTION 'INVALID_ACTION'; END IF;
  -- Serialize completions of different rounds at the same level. The inner
  -- scoring function reads this row to determine whether the pass is new.
  IF p_action='complete' AND r.quest_level IS NOT NULL THEN
    PERFORM 1 FROM public.quest_progress
      WHERE user_id=p_user_id AND mode=r.quest_mode AND level=r.quest_level FOR UPDATE;
  END IF;
  answer := public.game_action(p_user_id,p_action,p_data || jsonb_build_object('kind',r.kind));
  -- Preserve the inner function's first-pass signal before setting the
  -- navigation destination, which is also available on replays.
  IF p_action='complete' AND coalesce((answer->>'passed')::boolean,false)
     AND (answer->>'nextLevel') IS NOT NULL THEN
    answer := answer || jsonb_build_object('unlockedLevel',(answer->>'nextLevel')::integer);
  END IF;
  IF p_action='complete' AND coalesce((answer->>'passed')::boolean,false) AND r.quest_level<5 THEN
    answer := answer || jsonb_build_object('nextLevel',r.quest_level+1);
  END IF;
  RETURN answer;
END $$;

REVOKE ALL ON FUNCTION public.quest_action(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_action(uuid,text,jsonb) TO service_role;
