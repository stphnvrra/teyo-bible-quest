CREATE OR REPLACE FUNCTION public.quest_overview(p_user_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SET search_path='' AS $$
  WITH modes(mode) AS (VALUES ('quiz'),('matching'),('daily_challenge'),('practice_mistakes')),
  limits AS (
    SELECT m.mode,CASE WHEN m.mode IN ('quiz','matching') THEN coalesce((
      SELECT max(l.level) FROM public.fixed_quest_levels l WHERE l.mode=m.mode
    ),0) ELSE 5 END AS max_level FROM modes m
  ), levels AS (
    SELECT m.mode,m.max_level,greatest(1,least(m.max_level,coalesce((
      SELECT max(p.level)+1 FROM public.quest_progress p WHERE p.user_id=p_user_id AND p.mode=m.mode AND p.passed
    ),1))) AS current_level,
      EXISTS(SELECT 1 FROM public.quest_progress p WHERE p.user_id=p_user_id AND p.mode=m.mode AND p.level=m.max_level AND p.passed) AS all_completed
    FROM limits m
  ), attempts AS (
    SELECT r.session_id,r.quest_mode,r.quest_level,r.updated_at,jsonb_array_length(r.payload) AS total,
      (SELECT count(*) FROM jsonb_object_keys(r.progress)) AS answered
    FROM public.game_rounds r WHERE r.user_id=p_user_id AND NOT r.finalized
      AND r.quest_mode IN ('quiz','matching','daily_challenge','practice_mistakes')
      AND (r.quest_mode NOT IN ('quiz','matching') OR EXISTS (
        SELECT 1 FROM levels l WHERE l.mode=r.quest_mode AND l.current_level=r.quest_level
      ))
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
      'maxLevel',l.max_level,'itemCount',CASE WHEN l.mode='matching' THEN 6 ELSE 10 END,
      'passingScore',CASE WHEN l.mode='matching' THEN 100 ELSE 80 END,
      'nextLevel',CASE WHEN l.current_level<l.max_level THEN l.current_level+1 END,
      'allCompleted',l.all_completed,'lastFailed',coalesce((SELECT NOT (x.quest_result->>'passed')::boolean
        FROM latest x WHERE x.quest_mode=l.mode AND x.quest_level=l.current_level),false)) ORDER BY l.mode) FROM levels l),'[]'::jsonb),
    'attempts',coalesce((SELECT jsonb_agg(jsonb_build_object('sessionId',session_id,'mode',quest_mode,
      'level',quest_level,'answered',answered,'total',total,'updatedAt',updated_at) ORDER BY updated_at DESC,session_id DESC)
      FROM attempts),'[]'::jsonb))
$$;

REVOKE ALL ON FUNCTION public.quest_overview(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.quest_overview(uuid) TO service_role;
