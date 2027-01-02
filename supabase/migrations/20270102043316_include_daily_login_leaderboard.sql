-- Daily login rewards update total_xp directly and have their own claim ledger.
-- Record exact timestamps for new claims; older claims only have a UTC date.
ALTER TABLE public.daily_login_claims ADD COLUMN claimed_at timestamptz;
UPDATE public.daily_login_claims SET claimed_at = claim_date::timestamp AT TIME ZONE 'UTC';
ALTER TABLE public.daily_login_claims ALTER COLUMN claimed_at SET DEFAULT now();
ALTER TABLE public.daily_login_claims ALTER COLUMN claimed_at SET NOT NULL;
CREATE INDEX daily_login_claims_period_idx ON public.daily_login_claims(claimed_at,user_id);

-- All player profiles participate, regardless of legacy consent or admin flags.
-- Each reward source occurs once in the rolling-period ledger.
CREATE OR REPLACE FUNCTION public.get_quest_leaderboard(p_limit integer, p_offset integer, p_period text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH period_rewards AS (
    SELECT user_id, amount AS xp, created_at FROM public.quest_rewards
    UNION ALL
    SELECT user_id, xp, claimed_at AS created_at FROM public.daily_login_claims
  ), period_xp AS (
    SELECT user_id, sum(xp)::integer AS xp FROM period_rewards
    WHERE p_period IN ('weekly','monthly')
      AND created_at >= now() - CASE WHEN p_period='weekly' THEN interval '7 days' ELSE interval '30 days' END
    GROUP BY user_id
  ), ranked AS (
    SELECT p.id, coalesce(nullif(trim(p.display_name),''),p.username) AS name, p.avatar_url,
      CASE WHEN p_period='all_time' THEN coalesce(s.total_xp,0) ELSE coalesce(x.xp,0) END AS xp,
      coalesce(s.level,1) AS level
    FROM public.profiles p LEFT JOIN public.user_stats s ON s.user_id=p.id LEFT JOIN period_xp x ON x.user_id=p.id
  ), ordered AS (
    SELECT *, rank() OVER (ORDER BY xp DESC) AS position FROM ranked
  ), targets AS (
    (SELECT *,false AS own FROM ordered ORDER BY xp DESC,name,id LIMIT greatest(1,least(p_limit,100)) OFFSET greatest(0,p_offset))
    UNION ALL
    SELECT *,true AS own FROM ordered WHERE id=auth.uid()
  ), entries AS (
    SELECT jsonb_build_object('rank',position,'displayName',name,'avatarUrl',
      CASE WHEN avatar_url LIKE 'https://%' AND length(avatar_url)<2048 THEN avatar_url
        WHEN length(avatar_url)<1400000 AND avatar_url ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' THEN avatar_url
        ELSE NULL END,
      'totalXp',xp,'level',level,'isCurrentUser',id=auth.uid()) AS item, xp, name, id, own FROM targets
  )
  SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE jsonb_build_object(
    'total',(SELECT count(*) FROM ordered),
    'entries',coalesce((SELECT jsonb_agg(item ORDER BY xp DESC,name,id) FROM entries WHERE NOT own),'[]'::jsonb),
    'myEntry',(SELECT item FROM entries WHERE own)
  ) END
$$;
REVOKE ALL ON FUNCTION public.get_quest_leaderboard(integer,integer,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quest_leaderboard(integer,integer,text) TO authenticated, service_role;
