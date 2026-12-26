-- Ignore unfinished rounds superseded by a later completion at the same level.
-- Historical rounds, rewards and progression remain untouched.
-- Use the insertion time when comparing a new round with a prior completion.
ALTER TABLE public.game_rounds ALTER COLUMN created_at SET DEFAULT clock_timestamp();

CREATE OR REPLACE FUNCTION public.quest_resume(p_user_id uuid, p_session_id uuid) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.game_rounds%rowtype; selections jsonb; xp integer;
BEGIN
  SELECT * INTO r FROM public.game_rounds WHERE session_id=p_session_id AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  IF r.finalized OR (r.challenge_date IS NOT NULL AND r.challenge_date <> (now() AT TIME ZONE 'UTC')::date)
    THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  -- A later completed round supersedes older unfinished attempts at this level.
  IF EXISTS (SELECT 1 FROM public.game_rounds f WHERE f.user_id=p_user_id
    AND f.quest_mode=r.quest_mode AND f.quest_level=r.quest_level AND f.finalized
    AND f.updated_at >= r.created_at) THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  UPDATE public.game_rounds SET updated_at=clock_timestamp() WHERE session_id=p_session_id;
  SELECT coalesce(jsonb_object_agg(question_id::text,selected_option_id),'{}'::jsonb)
    INTO selections FROM public.user_answers WHERE session_id=p_session_id AND user_id=p_user_id;
  SELECT total_xp INTO xp FROM public.user_stats WHERE user_id=p_user_id;
  RETURN jsonb_build_object('sessionId',r.session_id,'mode',r.quest_mode,'level',r.quest_level,
    'kind',r.kind,'payload',r.payload,'progress',r.progress,'selections',selections,
    'boardOrder',r.board_order,'totalXp',coalesce(xp,0));
END $$;

CREATE OR REPLACE FUNCTION public.quest_find(p_user_id uuid, p_mode text, p_level integer) RETURNS uuid
LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT r.session_id FROM public.game_rounds r
  WHERE r.user_id=p_user_id AND r.quest_mode=p_mode AND r.quest_level=p_level AND NOT r.finalized
    AND (r.challenge_date IS NULL OR r.challenge_date=(now() AT TIME ZONE 'UTC')::date)
    AND NOT EXISTS (SELECT 1 FROM public.game_rounds f WHERE f.user_id=r.user_id
      AND f.quest_mode=r.quest_mode AND f.quest_level=r.quest_level AND f.finalized
      AND f.updated_at >= r.created_at)
  ORDER BY r.updated_at DESC, r.created_at DESC, r.session_id DESC LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.quest_overview(p_user_id uuid) RETURNS jsonb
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
      AND NOT EXISTS (SELECT 1 FROM public.game_rounds f WHERE f.user_id=r.user_id
        AND f.quest_mode=r.quest_mode AND f.quest_level=r.quest_level AND f.finalized
        AND f.updated_at >= r.created_at)
  ), latest AS (
    SELECT DISTINCT ON (quest_mode) quest_mode,quest_level,quest_result
    FROM public.game_rounds WHERE user_id=p_user_id AND finalized AND quest_result IS NOT NULL
    ORDER BY quest_mode,updated_at DESC,created_at DESC
  )
  SELECT jsonb_build_object(
    'lastCompletedMode',(SELECT quest_mode FROM public.game_rounds WHERE user_id=p_user_id AND finalized
      AND quest_mode IN ('quiz','matching') ORDER BY updated_at DESC,created_at DESC,session_id DESC LIMIT 1),
    'lastCompletedAt',(SELECT updated_at FROM public.game_rounds WHERE user_id=p_user_id AND finalized
      AND quest_mode IN ('quiz','matching') ORDER BY updated_at DESC,created_at DESC,session_id DESC LIMIT 1),
    'modes',coalesce((SELECT jsonb_agg(jsonb_build_object('mode',l.mode,'level',l.current_level,
      'allCompleted',l.all_completed,'lastFailed',coalesce((SELECT NOT (x.quest_result->>'passed')::boolean
        FROM latest x WHERE x.quest_mode=l.mode AND x.quest_level=l.current_level),false)) ORDER BY l.mode) FROM levels l),'[]'::jsonb),
    'attempts',coalesce((SELECT jsonb_agg(jsonb_build_object('sessionId',session_id,'mode',quest_mode,
      'level',quest_level,'answered',answered,'total',total,'updatedAt',updated_at) ORDER BY updated_at DESC,session_id DESC)
      FROM attempts),'[]'::jsonb))
$$;


REVOKE ALL ON FUNCTION public.quest_resume(uuid,uuid), public.quest_find(uuid,text,integer),
  public.quest_overview(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quest_resume(uuid,uuid), public.quest_find(uuid,text,integer),
  public.quest_overview(uuid) TO service_role;
