-- Seven claims form a cycle. Missing a UTC day pauses the cycle.
CREATE TABLE public.daily_login_rewards (
  day smallint PRIMARY KEY CHECK (day BETWEEN 1 AND 7),
  xp integer NOT NULL CHECK (xp > 0),
  achievement_id uuid REFERENCES public.achievements(id)
);
CREATE TABLE public.daily_login_claims (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claim_date date NOT NULL,
  cycle_day smallint NOT NULL REFERENCES public.daily_login_rewards(day),
  xp integer NOT NULL CHECK (xp > 0),
  achievement_id uuid REFERENCES public.achievements(id),
  badge_awarded boolean NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, claim_date)
);
ALTER TABLE public.daily_login_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_login_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_login_rewards, public.daily_login_claims FROM PUBLIC, anon, authenticated;

INSERT INTO public.achievements(id, name, description, icon, xp_reward, criteria_type, criteria_value)
VALUES
  ('6e000000-0000-4000-8000-000000000003', 'Morning Reader', 'Collect the third daily login reward.', 'book', 0, 'daily_login', 3),
  ('6e000000-0000-4000-8000-000000000005', 'Steady Reader', 'Collect the fifth daily login reward.', 'star', 0, 'daily_login', 5),
  ('6e000000-0000-4000-8000-000000000007', 'Weekly Reader', 'Collect the seventh daily login reward.', 'trophy', 0, 'daily_login', 7);
INSERT INTO public.daily_login_rewards(day, xp, achievement_id) VALUES
  (1,10,NULL),(2,15,NULL),(3,20,'6e000000-0000-4000-8000-000000000003'),
  (4,15,NULL),(5,25,'6e000000-0000-4000-8000-000000000005'),
  (6,20,NULL),(7,40,'6e000000-0000-4000-8000-000000000007');

CREATE FUNCTION public.daily_login_reward_status(p_user_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  today date := (now() AT TIME ZONE 'UTC')::date;
  latest public.daily_login_claims%ROWTYPE;
  rewards jsonb;
BEGIN
  SELECT * INTO latest FROM public.daily_login_claims
    WHERE user_id = p_user_id ORDER BY claim_date DESC LIMIT 1;
  SELECT jsonb_agg(jsonb_build_object(
    'day', r.day, 'xp', r.xp, 'badge', CASE WHEN a.id IS NULL THEN NULL ELSE
      jsonb_build_object('id', a.id, 'name', a.name, 'owned', EXISTS (
        SELECT 1 FROM public.user_achievements u WHERE u.user_id = p_user_id AND u.achievement_id = a.id
      )) END) ORDER BY r.day) INTO rewards
    FROM public.daily_login_rewards r LEFT JOIN public.achievements a ON a.id = r.achievement_id;
  RETURN jsonb_build_object('today', today, 'claimedToday', coalesce(latest.claim_date = today, false),
    'lastDay', latest.cycle_day, 'nextDay', coalesce(latest.cycle_day % 7 + 1, 1),
    'nextReset', (today + 1)::timestamp AT TIME ZONE 'UTC', 'rewards', rewards);
END $$;

CREATE FUNCTION public.claim_daily_login_reward(p_user_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  today date := (now() AT TIME ZONE 'UTC')::date;
  latest public.daily_login_claims%ROWTYPE;
  reward public.daily_login_rewards%ROWTYPE;
  badge_added boolean := false;
  badge_name text;
BEGIN
  -- The stats row serializes claims with other XP awards for this player.
  INSERT INTO public.user_stats(user_id) VALUES (p_user_id) ON CONFLICT DO NOTHING;
  PERFORM 1 FROM public.user_stats WHERE user_id = p_user_id FOR UPDATE;
  SELECT * INTO latest FROM public.daily_login_claims
    WHERE user_id = p_user_id ORDER BY claim_date DESC LIMIT 1;
  IF latest.claim_date = today THEN
    RETURN jsonb_build_object('claimed', false, 'awardedXp', 0, 'awardedBadge', NULL,
      'status', public.daily_login_reward_status(p_user_id));
  END IF;
  SELECT * INTO STRICT reward FROM public.daily_login_rewards
    WHERE day = coalesce(latest.cycle_day % 7 + 1, 1);
  IF reward.achievement_id IS NOT NULL THEN
    INSERT INTO public.user_achievements(user_id, achievement_id)
      VALUES (p_user_id, reward.achievement_id) ON CONFLICT DO NOTHING;
    badge_added := FOUND;
    IF badge_added THEN
      SELECT name INTO badge_name FROM public.achievements WHERE id = reward.achievement_id;
    END IF;
  END IF;
  INSERT INTO public.daily_login_claims(user_id, claim_date, cycle_day, xp, achievement_id, badge_awarded)
    VALUES (p_user_id, today, reward.day, reward.xp, reward.achievement_id, badge_added);
  UPDATE public.user_stats SET total_xp = coalesce(total_xp, 0) + reward.xp,
    level = public.game_level(coalesce(total_xp, 0) + reward.xp), updated_at = now()
    WHERE user_id = p_user_id;
  RETURN jsonb_build_object('claimed', true, 'awardedXp', reward.xp, 'awardedBadge', badge_name,
    'status', public.daily_login_reward_status(p_user_id));
END $$;

REVOKE ALL ON FUNCTION public.daily_login_reward_status(uuid), public.claim_daily_login_reward(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.daily_login_reward_status(uuid), public.claim_daily_login_reward(uuid) TO service_role;
