-- Server-only snapshots keep answer keys out of the Data API.
-- Apply after reconciling migration history in a disposable database first.
DROP TRIGGER IF EXISTS update_quiz_sessions_updated_at ON public.quiz_sessions;
DROP TRIGGER IF EXISTS update_matching_sessions_updated_at ON public.matching_sessions;

-- The legacy auth trigger inserted stats before its referenced profile existed.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger t JOIN pg_proc p ON p.oid=t.tgfoid
    JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE t.tgrelid='auth.users'::regclass AND t.tgname='on_auth_user_created'
      AND n.nspname='public' AND p.proname='handle_new_user'
  ) THEN
    DROP TRIGGER on_auth_user_created ON auth.users;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.game_rounds (
  session_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('quiz', 'matching')),
  payload jsonb NOT NULL,
  progress jsonb NOT NULL DEFAULT '{}'::jsonb,
  finalized boolean NOT NULL DEFAULT false,
  challenge_date date,
  completion jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS game_rounds_user_created_idx ON public.game_rounds(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS game_rounds_daily_idx ON public.game_rounds(user_id, challenge_date) WHERE challenge_date IS NOT NULL;
ALTER TABLE public.game_rounds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_rounds FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.game_rounds TO service_role;

-- Old award functions accepted unverified values. Revoke every overload.
DO $$
DECLARE f record;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('award_user_xp','update_user_stats','check_achievements','update_user_stats_after_quiz','check_and_award_achievements')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
  END LOOP;
END $$;

-- Keep question content and mutable scoring data private to the server.
DROP POLICY IF EXISTS "Anyone can read approved questions" ON public.questions;
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='questions' AND cmd='SELECT'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.questions', p.policyname);
  END LOOP;
END $$;
REVOKE ALL ON public.questions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.quiz_sessions, public.matching_sessions,
  public.user_answers, public.user_stats, public.user_achievements,
  public.daily_challenge_completions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;
GRANT UPDATE(display_name, avatar_url, leaderboard_opted_in, leaderboard_consent_at,
  leaderboard_notice_seen) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.game_level(p_xp integer) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE WHEN p_xp >= 11000 THEN 10 WHEN p_xp >= 8000 THEN 9
    WHEN p_xp >= 5500 THEN 8 WHEN p_xp >= 3500 THEN 7 WHEN p_xp >= 2000 THEN 6
    WHEN p_xp >= 1000 THEN 5 WHEN p_xp >= 500 THEN 4 WHEN p_xp >= 250 THEN 3
    WHEN p_xp >= 100 THEN 2 ELSE 1 END
$$;

-- One transaction per action; row locks serialize retries for a round.
CREATE OR REPLACE FUNCTION public.game_action(p_user_id uuid, p_action text, p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  r public.game_rounds%rowtype;
  q jsonb;
  result jsonb;
  sid uuid;
  key text;
  selected text;
  correct boolean;
  xp integer := 0;
  answered integer;
  right_count integer;
  total integer;
  bonus integer := 0;
  stats public.user_stats%rowtype;
  today date := (now() AT TIME ZONE 'UTC')::date;
  streak integer;
  mode_name text;
  achievement record;
  earned jsonb := '[]'::jsonb;
  reward integer := 0;
  eligible boolean;
  count_value integer;
BEGIN
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'INVALID_USER'; END IF;
  IF p_action = 'start' THEN
    -- Serialize starts for the same player, including daily challenge retries.
    PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));
    IF p_data->>'mode' = 'daily_challenge' THEN
      SELECT * INTO r FROM public.game_rounds WHERE user_id=p_user_id AND challenge_date=today;
      IF FOUND THEN
        IF r.finalized THEN RAISE EXCEPTION 'DAILY_COMPLETE'; END IF;
        RETURN jsonb_build_object('sessionId',r.session_id,'payload',r.payload);
      END IF;
    END IF;
    IF (SELECT count(*) FROM public.game_rounds WHERE user_id=p_user_id AND created_at > now()-interval '1 minute') >= 12 THEN
      RAISE EXCEPTION 'RATE_LIMITED';
    END IF;
    mode_name := p_data->>'kind';
    IF mode_name = 'quiz' THEN
      IF jsonb_array_length(p_data->'payload') < 1 THEN RAISE EXCEPTION 'INVALID_ROUND'; END IF;
      INSERT INTO public.quiz_sessions(user_id,mode,topic,difficulty,total_questions)
        VALUES(p_user_id, coalesce(p_data->>'mode','quiz'), nullif(p_data->>'topic',''),
          nullif(p_data->>'difficulty',''), jsonb_array_length(p_data->'payload')) RETURNING id INTO sid;
    ELSIF mode_name = 'matching' THEN
      IF jsonb_array_length(p_data->'payload') < 3 THEN RAISE EXCEPTION 'INVALID_ROUND'; END IF;
      INSERT INTO public.matching_sessions(user_id,total_pairs)
        VALUES(p_user_id,jsonb_array_length(p_data->'payload')) RETURNING id INTO sid;
    ELSE RAISE EXCEPTION 'INVALID_ROUND'; END IF;
    INSERT INTO public.game_rounds(session_id,user_id,kind,payload,challenge_date)
      VALUES(sid,p_user_id,mode_name,p_data->'payload', CASE WHEN p_data->>'mode'='daily_challenge' THEN today ELSE NULL END);
    RETURN jsonb_build_object('sessionId',sid);
  END IF;

  sid := (p_data->>'sessionId')::uuid;
  SELECT * INTO r FROM public.game_rounds WHERE session_id=sid AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND OR r.kind <> p_data->>'kind' THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  total := jsonb_array_length(r.payload);
  IF p_action='complete' AND r.finalized AND r.completion IS NOT NULL THEN RETURN r.completion; END IF;

  IF p_action = 'answer' AND r.kind = 'quiz' THEN
    key := p_data->>'questionId';
    IF r.progress ? key THEN RETURN r.progress->key; END IF;
    IF r.finalized THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
    SELECT value INTO q FROM jsonb_array_elements(r.payload) WHERE value->>'id'=key;
    IF q IS NULL THEN RAISE EXCEPTION 'INVALID_QUESTION'; END IF;
    selected := p_data->>'selectedOptionId';
    IF q->>'type' = 'fill_blank' THEN
      IF selected IS NULL OR selected !~ '^[0-9]+$' OR
        selected::integer >= coalesce(jsonb_array_length(q->'fill_blank_options'),0) THEN RAISE EXCEPTION 'INVALID_OPTION'; END IF;
      correct := selected = q->>'correct_fill_blank_index';
    ELSE
      IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(coalesce(q->'options','[]'::jsonb)) o WHERE o->>'id'=selected)
        THEN RAISE EXCEPTION 'INVALID_OPTION'; END IF;
      correct := selected = q->>'correct_option_id';
    END IF;
    correct := coalesce(correct,false);
    xp := CASE WHEN correct THEN 10 ELSE 2 END;
    result := jsonb_build_object('isCorrect',correct,'correctAnswerId',
      CASE WHEN q->>'type'='fill_blank' THEN q->'correct_fill_blank_index' ELSE q->'correct_option_id' END,
      'explanation',q->>'explanation','scriptureReference',q->>'scripture_reference',
      'translation',q->>'translation','xpEarned',xp);
    INSERT INTO public.user_answers(user_id,session_id,question_id,selected_option_id,is_correct,time_spent_ms)
      VALUES(p_user_id,sid,key::uuid,selected,correct,least(3600000,greatest(0,coalesce((p_data->>'timeSpentMs')::integer,0))));
    UPDATE public.quiz_sessions SET correct_answers=coalesce(correct_answers,0)+correct::integer,
      xp_earned=coalesce(xp_earned,0)+xp WHERE id=sid;
    UPDATE public.game_rounds SET progress=progress || jsonb_build_object(key,result) WHERE session_id=sid;
  ELSIF p_action = 'answer' AND r.kind = 'matching' THEN
    key := p_data->>'leftId';
    IF r.progress ? key THEN
      RETURN jsonb_build_object('matched',r.progress->key = to_jsonb(p_data->>'rightId'),'xpEarned',0);
    END IF;
    IF r.finalized THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
    SELECT value INTO q FROM jsonb_array_elements(r.payload) WHERE value->>'leftId'=key;
    IF q IS NULL OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(r.payload) WHERE value->>'rightId'=p_data->>'rightId')
      THEN RAISE EXCEPTION 'INVALID_PAIR'; END IF;
    correct := q->>'rightId'=p_data->>'rightId';
    IF NOT correct THEN RETURN jsonb_build_object('matched',false,'xpEarned',0); END IF;
    xp := 10;
    UPDATE public.game_rounds SET progress=progress || jsonb_build_object(key,p_data->>'rightId') WHERE session_id=sid;
    UPDATE public.matching_sessions SET pairs_matched=coalesce(pairs_matched,0)+1,
      xp_earned=coalesce(xp_earned,0)+xp WHERE id=sid;
    result := jsonb_build_object('matched',true,'xpEarned',xp);
  ELSIF p_action = 'complete' THEN
    SELECT count(*) INTO answered FROM jsonb_object_keys(r.progress);
    IF answered <> total THEN RAISE EXCEPTION 'ROUND_INCOMPLETE'; END IF;
    IF r.kind='quiz' THEN
      SELECT count(*) INTO right_count FROM public.user_answers WHERE session_id=sid AND user_id=p_user_id AND is_correct;
      IF NOT r.finalized THEN
        bonus := (CASE WHEN right_count=total THEN 50 ELSE 0 END)
          + (CASE WHEN r.challenge_date IS NOT NULL THEN 25 ELSE 0 END);
        UPDATE public.quiz_sessions SET completed_at=now(),score=round(100.0*right_count/total),
          xp_earned=coalesce(xp_earned,0)+bonus WHERE id=sid;
        IF r.challenge_date IS NOT NULL THEN
          INSERT INTO public.daily_challenges(date,question_ids,config)
            VALUES(r.challenge_date,ARRAY(SELECT (v->>'id')::uuid FROM jsonb_array_elements(r.payload) v),'{}'::jsonb)
            ON CONFLICT(date) DO NOTHING;
          INSERT INTO public.daily_challenge_completions(user_id,challenge_id,score,xp_earned)
            SELECT p_user_id,id,round(100.0*right_count/total),
              (SELECT xp_earned FROM public.quiz_sessions WHERE id=sid)
            FROM public.daily_challenges WHERE date=r.challenge_date ON CONFLICT DO NOTHING;
        END IF;
      END IF;
    ELSE
      right_count := answered;
      IF NOT r.finalized THEN
        bonus := 50;
        UPDATE public.matching_sessions SET completed_at=now(),score=100,
          time_seconds=greatest(0,extract(epoch FROM (now()-started_at))::integer),
          xp_earned=coalesce(xp_earned,0)+bonus WHERE id=sid;
      END IF;
    END IF;
    IF NOT r.finalized THEN
      xp := bonus;
      UPDATE public.game_rounds SET finalized=true WHERE session_id=sid;
    END IF;
    IF r.kind='quiz' THEN
      SELECT jsonb_build_object('sessionId',sid,'totalQuestions',total,'correctAnswers',right_count,
        'xpEarned',xp_earned,'completed',true) INTO result FROM public.quiz_sessions WHERE id=sid;
    ELSE
      SELECT jsonb_build_object('score',score,'pairsMatched',pairs_matched,'totalPairs',total_pairs,
        'timeSeconds',time_seconds,'xpEarned',xp_earned) INTO result FROM public.matching_sessions WHERE id=sid;
    END IF;
  ELSE RAISE EXCEPTION 'INVALID_ACTION'; END IF;

  IF xp > 0 OR p_action='complete' AND NOT r.finalized THEN
    INSERT INTO public.user_stats(user_id) VALUES(p_user_id) ON CONFLICT DO NOTHING;
    SELECT * INTO stats FROM public.user_stats WHERE user_id=p_user_id FOR UPDATE;
    streak := CASE WHEN stats.last_activity_date=today THEN coalesce(stats.current_streak,1)
      WHEN stats.last_activity_date=today-1 THEN coalesce(stats.current_streak,0)+1 ELSE 1 END;
    UPDATE public.user_stats SET total_xp=coalesce(total_xp,0)+xp,
      level=public.game_level(coalesce(total_xp,0)+xp),
      total_correct=coalesce(total_correct,0)+CASE WHEN p_action='answer' AND correct THEN 1 ELSE 0 END,
      total_questions=coalesce(total_questions,0)+CASE WHEN p_action='answer' THEN 1 ELSE 0 END,
      total_quizzes=coalesce(total_quizzes,0)+CASE WHEN p_action='complete' AND r.kind='quiz' THEN 1 ELSE 0 END,
      current_streak=streak,longest_streak=greatest(coalesce(longest_streak,0),streak),
      last_activity_date=today,updated_at=now() WHERE user_id=p_user_id;
  END IF;
  IF p_action='complete' AND NOT r.finalized THEN
    SELECT * INTO stats FROM public.user_stats WHERE user_id=p_user_id;
    FOR achievement IN SELECT * FROM public.achievements LOOP
      eligible := CASE achievement.criteria_type
        WHEN 'first_lesson' THEN stats.total_quizzes >= achievement.criteria_value
        WHEN 'correct_answers' THEN stats.total_correct >= achievement.criteria_value
        WHEN 'streak' THEN stats.current_streak >= achievement.criteria_value
        WHEN 'level_reached' THEN stats.level >= achievement.criteria_value
        ELSE false END;
      IF achievement.criteria_type='perfect_round' THEN
        SELECT count(*) INTO count_value FROM public.quiz_sessions
          WHERE user_id=p_user_id AND completed_at IS NOT NULL AND total_questions>0 AND correct_answers=total_questions;
        eligible := count_value >= achievement.criteria_value;
      ELSIF achievement.criteria_type='topic_explorer' THEN
        SELECT count(DISTINCT s.id) INTO count_value FROM public.quiz_sessions s
          JOIN public.user_answers a ON a.session_id=s.id JOIN public.questions q ON q.id=a.question_id
          WHERE s.user_id=p_user_id AND s.completed_at IS NOT NULL
            AND (q.topic=achievement.criteria_topic OR q.testament=CASE achievement.criteria_topic WHEN 'old-testament' THEN 'old' WHEN 'new-testament' THEN 'new' ELSE '' END);
        eligible := count_value >= achievement.criteria_value;
      END IF;
      IF eligible THEN
        INSERT INTO public.user_achievements(user_id,achievement_id) VALUES(p_user_id,achievement.id)
          ON CONFLICT DO NOTHING;
        IF FOUND THEN
          reward := reward + greatest(0,coalesce(achievement.xp_reward,0));
          earned := earned || jsonb_build_array(jsonb_build_object('id',achievement.id,'name',achievement.name,'xpReward',achievement.xp_reward));
        END IF;
      END IF;
    END LOOP;
    IF reward>0 THEN
      UPDATE public.user_stats SET total_xp=total_xp+reward,level=public.game_level(total_xp+reward),updated_at=now()
        WHERE user_id=p_user_id;
    END IF;
    result := result || jsonb_build_object('achievements',earned,'achievementXp',reward);
    UPDATE public.game_rounds SET completion=result WHERE session_id=sid;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.game_action(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_action(uuid,text,jsonb) TO service_role;

-- Bound unauthenticated account creation and login attempts across server instances.
CREATE TABLE IF NOT EXISTS public.auth_attempt_windows (
  bucket text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_attempt_windows_start_idx ON public.auth_attempt_windows(window_start);
ALTER TABLE public.auth_attempt_windows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auth_attempt_windows FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.auth_attempt_windows TO service_role;
CREATE OR REPLACE FUNCTION public.check_auth_attempt(p_bucket text, p_limit integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE n integer;
BEGIN
  IF random() < 0.01 THEN DELETE FROM public.auth_attempt_windows WHERE window_start < now()-interval '1 day'; END IF;
  INSERT INTO public.auth_attempt_windows(bucket,window_start,attempts)
    VALUES(p_bucket,now(),1)
    ON CONFLICT(bucket) DO UPDATE SET
      attempts=CASE WHEN public.auth_attempt_windows.window_start < now()-interval '10 minutes' THEN 1 ELSE public.auth_attempt_windows.attempts+1 END,
      window_start=CASE WHEN public.auth_attempt_windows.window_start < now()-interval '10 minutes' THEN now() ELSE public.auth_attempt_windows.window_start END
    RETURNING attempts INTO n;
  RETURN n <= greatest(1,least(p_limit,100));
END $$;
REVOKE ALL ON FUNCTION public.check_auth_attempt(text,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_auth_attempt(text,integer) TO service_role;
