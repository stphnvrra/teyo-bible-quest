-- Run in a disposable migrated database. All fixtures roll back.
BEGIN;
DO $test$
DECLARE
  u uuid := gen_random_uuid();
  v uuid := gen_random_uuid();
  today date := (now() AT TIME ZONE 'UTC')::date;
  s jsonb;
  r jsonb;
  i integer;
  amounts integer[] := ARRAY[10,15,20,15,25,20,40];
BEGIN
  IF has_function_privilege('authenticated','public.claim_daily_login_reward(uuid)','EXECUTE')
    OR has_function_privilege('anon','public.daily_login_reward_status(uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'Rewards RPC is exposed to browser roles';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.daily_login_claims'::regclass)
    OR has_table_privilege('authenticated','public.daily_login_claims','INSERT') THEN
    RAISE EXCEPTION 'Claims table is not protected';
  END IF;
  INSERT INTO auth.users(id,email) VALUES (u,u::text || '@example.invalid'),(v,v::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES (u,'daily_' || left(u::text,12)),(v,'daily_' || left(v::text,12));
  s := public.daily_login_reward_status(u);
  IF (s->>'claimedToday')::boolean OR (s->>'nextDay')::integer <> 1
    OR jsonb_array_length(s->'rewards') <> 7 THEN RAISE EXCEPTION 'Invalid initial status: %',s; END IF;
  FOR i IN 1..7 LOOP
    IF i > 1 THEN
      UPDATE public.daily_login_claims SET claim_date=today - (8-i)
        WHERE user_id=u AND claim_date=today;
    END IF;
    r := public.claim_daily_login_reward(u);
    IF NOT (r->>'claimed')::boolean OR (r->>'awardedXp')::integer <> amounts[i]
      OR NOT (r->'status'->>'claimedToday')::boolean
      OR (r->'status'->>'lastDay')::integer <> i THEN
      RAISE EXCEPTION 'Invalid claim for day %: %',i,r;
    END IF;
    IF (i IN (3,5,7)) <> (r->>'awardedBadge' IS NOT NULL) THEN
      RAISE EXCEPTION 'Invalid badge for day %: %',i,r;
    END IF;
    r := public.claim_daily_login_reward(u);
    IF (r->>'claimed')::boolean OR (r->>'awardedXp')::integer <> 0 THEN
      RAISE EXCEPTION 'Duplicate claim awarded rewards: %',r;
    END IF;
  END LOOP;
  IF (SELECT total_xp FROM public.user_stats WHERE user_id=u) <> 145
    OR (SELECT level FROM public.user_stats WHERE user_id=u) <> public.game_level(145)
    OR (SELECT count(*) FROM public.user_achievements WHERE user_id=u) <> 3 THEN
    RAISE EXCEPTION 'Incorrect cycle totals';
  END IF;
  -- A missed week still advances the cycle, and badges are not awarded twice.
  DELETE FROM public.daily_login_claims WHERE user_id=u AND cycle_day<>7;
  UPDATE public.daily_login_claims SET claim_date=today-20 WHERE user_id=u AND claim_date=today;
  r := public.claim_daily_login_reward(u);
  IF (r->'status'->>'lastDay')::integer <> 1 THEN RAISE EXCEPTION 'Cycle did not wrap'; END IF;
  DELETE FROM public.daily_login_claims WHERE user_id=u AND claim_date<>today AND cycle_day<>7;
  FOR i IN 2..3 LOOP
    UPDATE public.daily_login_claims SET claim_date=today-(4-i) WHERE user_id=u AND claim_date=today;
    r := public.claim_daily_login_reward(u);
  END LOOP;
  IF r->>'awardedBadge' IS NOT NULL OR (SELECT count(*) FROM public.user_achievements WHERE user_id=u) <> 3
    OR (SELECT total_xp FROM public.user_stats WHERE user_id=u) <> 190 THEN
    RAISE EXCEPTION 'Repeat cycle duplicated a badge or lost XP';
  END IF;
  IF (public.daily_login_reward_status(v)->>'nextDay')::integer <> 1 THEN
    RAISE EXCEPTION 'Rewards leaked between users';
  END IF;
END $test$;

-- Rolling rankings include each login claim once, while all-time uses the
-- already-credited balance. Historical claims use their recorded timestamps.
DO $test$
DECLARE
  u uuid := gen_random_uuid();
  result jsonb;
  claim jsonb;
  today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  INSERT INTO auth.users(id,email) VALUES (u,u::text || '@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES (u,'rank_' || left(u::text,12));
  claim := public.claim_daily_login_reward(u);
  IF (claim->>'awardedXp')::integer IS DISTINCT FROM 10 THEN
    RAISE EXCEPTION 'Initial login reward missing';
  END IF;
  claim := public.claim_daily_login_reward(u);
  IF (claim->>'awardedXp')::integer IS DISTINCT FROM 0
    OR (SELECT count(*) FROM public.daily_login_claims WHERE user_id=u) <> 1 THEN
    RAISE EXCEPTION 'Duplicate login claim was counted';
  END IF;
  INSERT INTO public.daily_login_claims(user_id,claim_date,cycle_day,xp,claimed_at) VALUES
    (u,today-10,2,15,now()-interval '10 days'),
    (u,today-45,3,20,now()-interval '45 days');
  INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount,created_at) VALUES
    (u,'quiz',1,'rank-recent',30,now()-interval '2 days'),
    (u,'quiz',1,'rank-month',40,now()-interval '12 days'),
    (u,'quiz',1,'rank-old',50,now()-interval '45 days');
  UPDATE public.user_stats SET total_xp=165,level=public.game_level(165) WHERE user_id=u;
  PERFORM set_config('request.jwt.claim.sub',u::text,true);
  result := public.get_quest_leaderboard(100,0,'weekly');
  IF (result->'myEntry'->>'totalXp')::integer IS DISTINCT FROM 40 THEN
    RAISE EXCEPTION 'Weekly ranking omitted or duplicated rewards: %',result->'myEntry';
  END IF;
  result := public.get_quest_leaderboard(100,0,'monthly');
  IF (result->'myEntry'->>'totalXp')::integer IS DISTINCT FROM 95 THEN
    RAISE EXCEPTION 'Monthly ranking omitted or duplicated rewards: %',result->'myEntry';
  END IF;
  result := public.get_quest_leaderboard(100,0,'all_time');
  IF (result->'myEntry'->>'totalXp')::integer IS DISTINCT FROM 165 THEN
    RAISE EXCEPTION 'All-time ranking double counted rewards: %',result->'myEntry';
  END IF;
  PERFORM set_config('request.jwt.claim.sub','',true);
  IF public.get_quest_leaderboard(100,0,'weekly') IS NOT NULL THEN
    RAISE EXCEPTION 'Anonymous ranking unexpectedly returned';
  END IF;
END $test$;
ROLLBACK;
