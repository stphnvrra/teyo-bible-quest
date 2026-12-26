-- Resume existing verified rounds without changing balances or historical results.
ALTER TABLE public.game_rounds ADD COLUMN updated_at timestamptz, ADD COLUMN board_order jsonb;
UPDATE public.game_rounds SET updated_at=created_at;
ALTER TABLE public.game_rounds ALTER COLUMN updated_at SET DEFAULT now(), ALTER COLUMN updated_at SET NOT NULL;
UPDATE public.game_rounds r SET board_order=(
  SELECT coalesce(jsonb_agg(v->>'rightId' ORDER BY random()),'[]'::jsonb)
  FROM jsonb_array_elements(r.payload) v
) WHERE kind='matching';
CREATE INDEX game_rounds_resume_idx ON public.game_rounds(user_id,quest_mode,quest_level,updated_at DESC) WHERE NOT finalized;

CREATE FUNCTION public.touch_quest_round() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF NEW.progress IS DISTINCT FROM OLD.progress OR NEW.finalized IS DISTINCT FROM OLD.finalized THEN
    NEW.updated_at := clock_timestamp();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER touch_quest_round BEFORE UPDATE ON public.game_rounds
  FOR EACH ROW EXECUTE FUNCTION public.touch_quest_round();

-- Only the application server receives the private payload. It strips answer keys.
CREATE FUNCTION public.quest_resume(p_user_id uuid, p_session_id uuid) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.game_rounds%rowtype; selections jsonb; xp integer;
BEGIN
  SELECT * INTO r FROM public.game_rounds WHERE session_id=p_session_id AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  IF r.finalized OR (r.challenge_date IS NOT NULL AND r.challenge_date <> (now() AT TIME ZONE 'UTC')::date)
    THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  UPDATE public.game_rounds SET updated_at=clock_timestamp() WHERE session_id=p_session_id;
  SELECT coalesce(jsonb_object_agg(question_id::text,selected_option_id),'{}'::jsonb)
    INTO selections FROM public.user_answers WHERE session_id=p_session_id AND user_id=p_user_id;
  SELECT total_xp INTO xp FROM public.user_stats WHERE user_id=p_user_id;
  RETURN jsonb_build_object('sessionId',r.session_id,'mode',r.quest_mode,'level',r.quest_level,
    'kind',r.kind,'payload',r.payload,'progress',r.progress,'selections',selections,
    'boardOrder',r.board_order,'totalXp',coalesce(xp,0));
END $$;

CREATE FUNCTION public.quest_find(p_user_id uuid, p_mode text, p_level integer) RETURNS uuid
LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT session_id FROM public.game_rounds
  WHERE user_id=p_user_id AND quest_mode=p_mode AND quest_level=p_level AND NOT finalized
    AND (challenge_date IS NULL OR challenge_date=(now() AT TIME ZONE 'UTC')::date)
  ORDER BY updated_at DESC, created_at DESC, session_id DESC LIMIT 1
$$;

CREATE FUNCTION public.quest_start(p_user_id uuid, p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE m text; lvl integer; sid uuid; started jsonb;
BEGIN
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'INVALID_USER'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));
  m := CASE WHEN p_data->>'kind'='matching' THEN 'matching' ELSE coalesce(p_data->>'mode','quiz') END;
  lvl := coalesce((p_data->>'level')::integer,1);
  IF m NOT IN ('quiz','matching','daily_challenge','practice_mistakes') OR lvl NOT BETWEEN 1 AND 5
    OR (lvl>1 AND NOT EXISTS(SELECT 1 FROM public.quest_progress WHERE user_id=p_user_id AND mode=m AND level=lvl-1 AND passed))
    THEN RAISE EXCEPTION 'LEVEL_LOCKED'; END IF;
  sid := public.quest_find(p_user_id,m,lvl);
  IF sid IS NULL THEN
    started := public.game_action(p_user_id,'start',p_data);
    sid := (started->>'sessionId')::uuid;
    IF m='matching' THEN
      UPDATE public.game_rounds r SET board_order=(
        SELECT jsonb_agg(v->>'rightId' ORDER BY random()) FROM jsonb_array_elements(r.payload) v
      ) WHERE r.session_id=sid AND board_order IS NULL;
    END IF;
  END IF;
  RETURN public.quest_resume(p_user_id,sid);
END $$;

-- Serialize submissions on the round and return zero incremental XP for retries.
CREATE FUNCTION public.quest_action(p_user_id uuid, p_action text, p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.game_rounds%rowtype; k text; selected text; previous text; answer jsonb; xp integer;
BEGIN
  SELECT * INTO r FROM public.game_rounds WHERE session_id=(p_data->>'sessionId')::uuid AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND OR (p_data ? 'kind' AND r.kind <> p_data->>'kind') THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  IF r.challenge_date IS NOT NULL AND r.challenge_date <> (now() AT TIME ZONE 'UTC')::date
    THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  SELECT coalesce(total_xp,0) INTO xp FROM public.user_stats WHERE user_id=p_user_id;
  IF p_action='complete' AND r.quest_result IS NOT NULL THEN
    answer := r.quest_result || jsonb_build_object('totalXp',coalesce(xp,0),'completionBonus',0,'achievementXp',0,'achievements','[]'::jsonb);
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
  answer := public.game_action(p_user_id,p_action,p_data || jsonb_build_object('kind',r.kind));
  IF p_action='complete' AND coalesce((answer->>'passed')::boolean,false) AND r.quest_level<5 THEN
    answer := answer || jsonb_build_object('nextLevel',r.quest_level+1);
  END IF;
  RETURN answer;
END $$;

CREATE FUNCTION public.quest_overview(p_user_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SET search_path='' AS $$
  WITH modes(mode) AS (VALUES ('quiz'),('matching'),('daily_challenge'),('practice_mistakes')),
  levels AS (
    SELECT m.mode, least(5,coalesce((SELECT max(p.level)+1 FROM public.quest_progress p
      WHERE p.user_id=p_user_id AND p.mode=m.mode AND p.passed),1)) AS current_level,
      EXISTS(SELECT 1 FROM public.quest_progress p WHERE p.user_id=p_user_id AND p.mode=m.mode AND p.level=5 AND p.passed) AS all_completed
    FROM modes m
  ), attempts AS (
    SELECT r.session_id,r.quest_mode,r.quest_level,r.updated_at,jsonb_array_length(r.payload) AS total,
      (SELECT count(*) FROM jsonb_object_keys(r.progress)) AS answered
    FROM public.game_rounds r WHERE r.user_id=p_user_id AND NOT r.finalized
      AND r.quest_mode IN ('quiz','matching','daily_challenge','practice_mistakes')
      AND (r.challenge_date IS NULL OR r.challenge_date=(now() AT TIME ZONE 'UTC')::date)
  ), latest AS (
    SELECT DISTINCT ON (quest_mode) quest_mode,quest_level,quest_result
    FROM public.game_rounds WHERE user_id=p_user_id AND finalized AND quest_result IS NOT NULL
    ORDER BY quest_mode,updated_at DESC,created_at DESC
  )
  SELECT jsonb_build_object(
    'lastCompletedMode',(SELECT quest_mode FROM public.game_rounds WHERE user_id=p_user_id AND finalized
      AND quest_mode IN ('quiz','matching') ORDER BY updated_at DESC,created_at DESC LIMIT 1),
    'modes',coalesce((SELECT jsonb_agg(jsonb_build_object('mode',l.mode,'level',l.current_level,
      'allCompleted',l.all_completed,'lastFailed',coalesce((SELECT NOT (x.quest_result->>'passed')::boolean
        FROM latest x WHERE x.quest_mode=l.mode AND x.quest_level=l.current_level),false)) ORDER BY l.mode) FROM levels l),'[]'::jsonb),
    'attempts',coalesce((SELECT jsonb_agg(jsonb_build_object('sessionId',session_id,'mode',quest_mode,
      'level',quest_level,'answered',answered,'total',total,'updatedAt',updated_at) ORDER BY updated_at DESC,session_id DESC)
      FROM attempts),'[]'::jsonb))
$$;

REVOKE ALL ON FUNCTION public.touch_quest_round(), public.quest_resume(uuid,uuid), public.quest_find(uuid,text,integer),
  public.quest_start(uuid,jsonb), public.quest_action(uuid,text,jsonb), public.quest_overview(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_resume(uuid,uuid), public.quest_find(uuid,text,integer),
  public.quest_start(uuid,jsonb), public.quest_action(uuid,text,jsonb), public.quest_overview(uuid) TO service_role;
