-- Five lives per matching attempt. Existing attempts start with five lives.
ALTER TABLE public.game_rounds
  ADD COLUMN matching_mistakes integer NOT NULL DEFAULT 0 CHECK (matching_mistakes BETWEEN 0 AND 5),
  ADD COLUMN matching_mistake_requests jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Keep the existing scoring and progression logic behind the public RPC.
ALTER FUNCTION public.quest_action(uuid,text,jsonb) RENAME TO quest_action_core;
REVOKE ALL ON FUNCTION public.quest_action_core(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_action_core(uuid,text,jsonb) TO service_role;

CREATE FUNCTION public.quest_action(p_user_id uuid, p_action text, p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
  r public.game_rounds%rowtype;
  pair jsonb;
  request_id text;
  prior jsonb;
  answer jsonb;
  failed_result jsonb;
  remaining integer;
  matched_count integer;
  pair_count integer;
  earned integer;
  player_xp integer;
BEGIN
  IF p_action <> 'answer' OR p_data->>'kind' IS DISTINCT FROM 'matching' THEN
    RETURN public.quest_action_core(p_user_id,p_action,p_data);
  END IF;

  SELECT * INTO r FROM public.game_rounds
    WHERE session_id=(p_data->>'sessionId')::uuid AND user_id=p_user_id AND kind='matching' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  request_id := (p_data->>'submissionId')::uuid::text;
  IF request_id IS NULL THEN RAISE EXCEPTION 'INVALID_PAIR'; END IF;
  prior := r.matching_mistake_requests->request_id;
  IF prior IS NOT NULL THEN
    IF prior->>'leftId' IS DISTINCT FROM p_data->>'leftId' OR prior->>'rightId' IS DISTINCT FROM p_data->>'rightId'
      THEN RAISE EXCEPTION 'STALE_ANSWER'; END IF;
    RETURN prior->'response';
  END IF;
  IF r.finalized OR r.matching_mistakes >= 5 THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  IF r.progress ? (p_data->>'leftId') THEN
    answer := public.quest_action_core(p_user_id,p_action,p_data);
    RETURN answer || jsonb_build_object('heartsRemaining',5-r.matching_mistakes);
  END IF;
  SELECT value INTO pair FROM jsonb_array_elements(r.payload) WHERE value->>'leftId'=p_data->>'leftId';
  IF pair IS NULL OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(r.payload) WHERE value->>'rightId'=p_data->>'rightId')
    THEN RAISE EXCEPTION 'INVALID_PAIR'; END IF;
  IF pair->>'rightId'=p_data->>'rightId' THEN
    answer := public.quest_action_core(p_user_id,p_action,p_data);
    RETURN answer || jsonb_build_object('heartsRemaining',5-r.matching_mistakes);
  END IF;

  remaining := 4-r.matching_mistakes;
  answer := jsonb_build_object('matched',false,'xpEarned',0,'heartsRemaining',remaining,'failed',remaining=0);
  IF remaining=0 THEN
    SELECT count(*) INTO matched_count FROM jsonb_object_keys(r.progress);
    pair_count := jsonb_array_length(r.payload);
    SELECT coalesce(xp_earned,0) INTO earned FROM public.matching_sessions WHERE id=r.session_id;
    SELECT coalesce(total_xp,0) INTO player_xp FROM public.user_stats WHERE user_id=p_user_id;
    failed_result := jsonb_build_object('passed',false,'level',r.quest_level,'mode',r.quest_mode,
      'score',round(100.0*matched_count/greatest(1,pair_count))::integer,
      'pairsMatched',matched_count,'totalPairs',pair_count,'xpEarned',coalesce(earned,0),
      'totalXp',coalesce(player_xp,0),'completionBonus',0,'achievementXp',0,'achievements','[]'::jsonb);
    UPDATE public.matching_sessions SET completed_at=now(), score=(failed_result->>'score')::integer,
      time_seconds=greatest(0,extract(epoch FROM (now()-started_at))::integer) WHERE id=r.session_id;
    UPDATE public.quest_progress SET best_score=greatest(best_score,(failed_result->>'score')::integer)
      WHERE user_id=p_user_id AND mode=r.quest_mode AND level=r.quest_level;
    answer := answer || jsonb_build_object('result',failed_result,'totalXp',coalesce(player_xp,0));
  END IF;
  UPDATE public.game_rounds SET matching_mistakes=matching_mistakes+1,
    matching_mistake_requests=matching_mistake_requests || jsonb_build_object(request_id,
      jsonb_build_object('leftId',p_data->>'leftId','rightId',p_data->>'rightId','response',answer)),
    finalized=(remaining=0),
    quest_result=CASE WHEN remaining=0 THEN failed_result ELSE quest_result END,
    completion=CASE WHEN remaining=0 THEN failed_result ELSE completion END
    WHERE session_id=r.session_id;
  RETURN answer;
END $$;
REVOKE ALL ON FUNCTION public.quest_action(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_action(uuid,text,jsonb) TO service_role;

ALTER FUNCTION public.quest_resume(uuid,uuid) RENAME TO quest_resume_core;
REVOKE ALL ON FUNCTION public.quest_resume_core(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_resume_core(uuid,uuid) TO service_role;
CREATE FUNCTION public.quest_resume(p_user_id uuid, p_session_id uuid) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE answer jsonb; mistakes integer;
BEGIN
  answer := public.quest_resume_core(p_user_id,p_session_id);
  IF answer->>'kind'='matching' THEN
    SELECT matching_mistakes INTO mistakes FROM public.game_rounds
      WHERE session_id=p_session_id AND user_id=p_user_id;
    answer := answer || jsonb_build_object('heartsRemaining',5-coalesce(mistakes,0));
  END IF;
  RETURN answer;
END $$;
REVOKE ALL ON FUNCTION public.quest_resume(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_resume(uuid,uuid) TO service_role;
