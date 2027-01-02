-- Disposable database only. Historical consent flags do not control participation.
BEGIN;
DO $test$
DECLARE
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  ranking jsonb;
  legacy jsonb;
  period jsonb;
BEGIN
  INSERT INTO auth.users(id,email) VALUES
    (a,a::text || '@example.invalid'),(b,b::text || '@example.invalid'),(c,c::text || '@example.invalid');
  INSERT INTO public.profiles(id,username,display_name,leaderboard_opted_in,is_admin) VALUES
    (a,'rank_' || left(replace(a::text,'-',''),12),'Legacy opt-out',false,false),
    (b,'rank_' || left(replace(b::text,'-',''),12),'Legacy opt-in',true,false),
    (c,'rank_' || left(replace(c::text,'-',''),12),'Admin player',false,true);
  PERFORM public.claim_daily_login_reward(a);
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  ranking := public.get_quest_leaderboard(100,0,'all_time');
  legacy := public.get_leaderboard_page(100,0);
  period := public.get_quest_leaderboard(100,0,'weekly');
  IF NOT (ranking->'entries' @> '[{"displayName":"Legacy opt-out"},{"displayName":"Legacy opt-in"},{"displayName":"Admin player"}]'::jsonb)
    OR legacy->'entries' IS DISTINCT FROM ranking->'entries'
    OR NOT (legacy->>'optedIn')::boolean
    OR (period->'myEntry'->>'totalXp')::integer <> 10
    OR (ranking->'myEntry'->>'totalXp')::integer <> 10 THEN
    RAISE EXCEPTION 'Leaderboard participation or daily XP failed: %, %, %',ranking,legacy,period;
  END IF;
  PERFORM set_config('request.jwt.claim.sub','',true);
  IF public.get_quest_leaderboard(100,0,'all_time') IS NOT NULL THEN
    RAISE EXCEPTION 'Anonymous ranking was exposed';
  END IF;
END;
$test$;
ROLLBACK;
