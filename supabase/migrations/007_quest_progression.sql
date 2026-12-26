-- Persistent per-mode quest levels. Existing player XP and history are preserved.
CREATE TABLE public.quest_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('quiz','matching','daily_challenge','practice_mistakes')),
  level integer NOT NULL CHECK (level BETWEEN 1 AND 5),
  passed boolean NOT NULL DEFAULT false,
  best_score integer NOT NULL DEFAULT 0,
  attempts integer NOT NULL DEFAULT 0,
  completed_at timestamptz,
  PRIMARY KEY(user_id,mode,level)
);
ALTER TABLE public.quest_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quest_progress FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.quest_progress TO service_role;
CREATE TABLE public.quest_rewards (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode text NOT NULL, level integer NOT NULL, reward_key text NOT NULL,
  amount integer NOT NULL CHECK (amount >= 0), created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,mode,level,reward_key)
);
ALTER TABLE public.quest_rewards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quest_rewards FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.quest_rewards TO service_role;
CREATE INDEX quest_rewards_period_idx ON public.quest_rewards(created_at,user_id);
-- Snapshot historical session rewards for period rankings without changing existing balances.
INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount,created_at)
  SELECT user_id,'legacy',0,'quiz:' || id::text,xp_earned,coalesce(completed_at,started_at)
  FROM public.quiz_sessions WHERE coalesce(xp_earned,0)>0
  UNION ALL
  SELECT user_id,'legacy',0,'matching:' || id::text,xp_earned,coalesce(completed_at,started_at)
  FROM public.matching_sessions WHERE coalesce(xp_earned,0)>0;

ALTER TABLE public.game_rounds ADD COLUMN IF NOT EXISTS completion jsonb;
ALTER TABLE public.game_rounds ADD COLUMN quest_mode text, ADD COLUMN quest_level integer,
  ADD COLUMN quest_result jsonb;

-- Preserve unfinished legacy rounds without fabricating completed levels.
UPDATE public.game_rounds r SET quest_mode=coalesce(s.mode::text,'quiz'), quest_level=1
  FROM public.quiz_sessions s WHERE r.session_id=s.id AND r.kind='quiz' AND NOT r.finalized;
UPDATE public.game_rounds SET quest_mode='matching',quest_level=1 WHERE kind='matching' AND NOT finalized AND quest_level IS NULL;
INSERT INTO public.quest_progress(user_id,mode,level,attempts)
  SELECT user_id,quest_mode,quest_level,count(*)::integer FROM public.game_rounds
  WHERE NOT finalized AND quest_level IS NOT NULL GROUP BY user_id,quest_mode,quest_level;

ALTER TABLE public.profiles ADD COLUMN preferred_difficulty text NOT NULL DEFAULT 'easy'
  CHECK (preferred_difficulty IN ('easy','medium','hard')),
  ADD COLUMN favorite_topic text CHECK (favorite_topic IN ('Life of Jesus','Old Testament','Apostles','People and Events','Parables')),
  ADD COLUMN onboarding_completed_at timestamptz;
UPDATE public.profiles SET onboarding_completed_at=created_at;


CREATE OR REPLACE FUNCTION public.game_action_v2(p_user_id uuid, p_action text, p_data jsonb)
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
        RETURN jsonb_build_object('sessionId',r.session_id,'payload',r.payload,'level',r.quest_level,'mode',r.quest_mode);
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
    xp := 0;
    IF correct THEN
      INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount) VALUES(p_user_id,r.quest_mode,r.quest_level,'question:' || key || CASE WHEN r.challenge_date IS NOT NULL THEN ':' || r.challenge_date::text ELSE '' END,10) ON CONFLICT DO NOTHING;
      IF FOUND THEN xp := 10; END IF;
    END IF;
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
    INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount) VALUES(p_user_id,r.quest_mode,r.quest_level,'pair:' || md5(coalesce(q->>'left',q->>'leftId') || ':' || coalesce(q->>'right',q->>'rightId')),10) ON CONFLICT DO NOTHING;
    xp := CASE WHEN FOUND THEN 10 ELSE 0 END;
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
        IF right_count=total THEN
          INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount) VALUES(p_user_id,r.quest_mode,r.quest_level,'perfect',50) ON CONFLICT DO NOTHING;
          IF FOUND THEN bonus := bonus + 50; END IF;
        END IF;
        IF r.challenge_date IS NOT NULL THEN
          INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount) VALUES(p_user_id,r.quest_mode,r.quest_level,'daily:' || r.challenge_date::text,25) ON CONFLICT DO NOTHING;
          IF FOUND THEN bonus := bonus + 25; END IF;
        END IF;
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
        INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount) VALUES(p_user_id,r.quest_mode,r.quest_level,'completion',50) ON CONFLICT DO NOTHING;
        bonus := CASE WHEN FOUND THEN 50 ELSE 0 END;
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

  IF p_action='answer' OR p_action='complete' AND NOT r.finalized THEN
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
          INSERT INTO public.quest_rewards(user_id,mode,level,reward_key,amount)
            VALUES(p_user_id,r.quest_mode,r.quest_level,'achievement:' || achievement.id::text,greatest(0,coalesce(achievement.xp_reward,0)))
            ON CONFLICT DO NOTHING;
          reward := reward + greatest(0,coalesce(achievement.xp_reward,0));
          earned := earned || jsonb_build_array(jsonb_build_object('id',achievement.id,'name',achievement.name,'xpReward',achievement.xp_reward));
        END IF;
      END IF;
    END LOOP;
    IF reward>0 THEN
      UPDATE public.user_stats SET total_xp=total_xp+reward,level=public.game_level(total_xp+reward),updated_at=now()
        WHERE user_id=p_user_id;
    END IF;
    result := result || jsonb_build_object('achievements',earned,'achievementXp',reward,'completionBonus',bonus);
    UPDATE public.game_rounds SET completion=result WHERE session_id=sid;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.game_action_v2(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_action_v2(uuid,text,jsonb) TO service_role;


-- The wrapper validates level access and commits unlocks in the same transaction as scoring.
CREATE OR REPLACE FUNCTION public.game_action(p_user_id uuid, p_action text, p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  m text; lvl integer; r public.game_rounds%rowtype; answer jsonb; score_value integer;
  passed_level boolean; unlocked boolean := false; xp_total integer; required_score integer := 80;
BEGIN
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'INVALID_USER'; END IF;
  IF p_action='start' THEN
    PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));
    m := CASE WHEN p_data->>'kind'='matching' THEN 'matching' ELSE coalesce(p_data->>'mode','quiz') END;
    IF m NOT IN ('quiz','matching','daily_challenge','practice_mistakes') THEN RAISE EXCEPTION 'INVALID_LEVEL'; END IF;
    lvl := coalesce((p_data->>'level')::integer,1);
    IF lvl NOT BETWEEN 1 AND 5 OR (lvl>1 AND NOT EXISTS (
      SELECT 1 FROM public.quest_progress WHERE user_id=p_user_id AND mode=m AND level=lvl-1 AND passed
    )) THEN RAISE EXCEPTION 'LEVEL_LOCKED'; END IF;
    answer := public.game_action_v2(p_user_id,p_action,p_data);
    UPDATE public.game_rounds SET quest_mode=m, quest_level=lvl
      WHERE session_id=(answer->>'sessionId')::uuid AND quest_level IS NULL;
    IF FOUND THEN
      INSERT INTO public.quest_progress(user_id,mode,level,attempts) VALUES(p_user_id,m,lvl,1)
      ON CONFLICT(user_id,mode,level) DO UPDATE SET attempts=public.quest_progress.attempts+1;
    END IF;
    SELECT coalesce(total_xp,0) INTO xp_total FROM public.user_stats WHERE user_id=p_user_id;
    RETURN jsonb_build_object('level',lvl,'mode',m,'totalXp',coalesce(xp_total,0)) || answer;
  END IF;
  SELECT * INTO r FROM public.game_rounds WHERE session_id=(p_data->>'sessionId')::uuid AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  IF p_action='complete' AND r.quest_result IS NOT NULL THEN RETURN r.quest_result; END IF;
  answer := public.game_action_v2(p_user_id,p_action,p_data);
  SELECT coalesce(total_xp,0) INTO xp_total FROM public.user_stats WHERE user_id=p_user_id;
  answer := answer || jsonb_build_object('totalXp',coalesce(xp_total,0));
  IF p_action='complete' AND r.quest_level IS NOT NULL THEN
    score_value := CASE WHEN r.kind='matching' THEN 100 ELSE
      round(100.0*(answer->>'correctAnswers')::integer/greatest(1,(answer->>'totalQuestions')::integer))::integer END;
    passed_level := score_value >= CASE WHEN r.kind='matching' THEN 100 ELSE required_score END;
    SELECT passed INTO unlocked FROM public.quest_progress WHERE user_id=p_user_id AND mode=r.quest_mode AND level=r.quest_level;
    UPDATE public.quest_progress SET best_score=greatest(best_score,score_value),
      passed=passed OR passed_level,
      completed_at=CASE WHEN passed_level THEN coalesce(completed_at,now()) ELSE completed_at END
      WHERE user_id=p_user_id AND mode=r.quest_mode AND level=r.quest_level;
    -- A newly passed level is identified by the result recorded before this transaction.
    answer := answer || jsonb_build_object('level',r.quest_level,'mode',r.quest_mode,'passed',passed_level,
      'score',score_value,'nextLevel',CASE WHEN passed_level AND NOT coalesce(unlocked,false) AND r.quest_level<5 THEN r.quest_level+1 ELSE NULL END);
    UPDATE public.game_rounds SET quest_result=answer WHERE session_id=r.session_id;
  END IF;
  RETURN answer;
END $$;
REVOKE ALL ON FUNCTION public.game_action(uuid,text,jsonb), public.game_action_v2(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_action(uuid,text,jsonb), public.game_action_v2(uuid,text,jsonb) TO service_role;

-- Leaderboard participation is automatic, including legacy opted-out profiles.
UPDATE public.profiles SET leaderboard_opted_in=true, leaderboard_notice_seen=true;
ALTER TABLE public.profiles ALTER COLUMN leaderboard_opted_in SET DEFAULT true;
REVOKE UPDATE(leaderboard_opted_in, leaderboard_consent_at, leaderboard_notice_seen) ON public.profiles FROM authenticated;

CREATE OR REPLACE FUNCTION public.get_quest_leaderboard(p_limit integer, p_offset integer, p_period text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH period_xp AS (
    SELECT user_id, sum(amount)::integer AS xp FROM public.quest_rewards
    WHERE p_period IN ('weekly','monthly')
      AND created_at >= now() - CASE WHEN p_period='weekly' THEN interval '7 days' ELSE interval '30 days' END
    GROUP BY user_id
  ), ranked AS (
    SELECT p.id, coalesce(nullif(trim(p.display_name),''),p.username) AS name, p.avatar_url,
      CASE WHEN p_period='all_time' THEN coalesce(s.total_xp,0) ELSE coalesce(x.xp,0) END AS xp,
      coalesce(s.level,1) AS level
    FROM public.profiles p LEFT JOIN public.user_stats s ON s.user_id=p.id LEFT JOIN period_xp x ON x.user_id=p.id
    WHERE NOT coalesce(p.is_admin,false)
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

-- Select only the questions needed for a round. Correct answers never leave the server.
CREATE INDEX IF NOT EXISTS questions_quest_selection_idx
  ON public.questions(review_status,type,difficulty,topic);
CREATE INDEX IF NOT EXISTS user_answers_quest_mistakes_idx
  ON public.user_answers(user_id,is_correct,answered_at DESC);
CREATE OR REPLACE FUNCTION public.select_quest_questions(
  p_user_id uuid, p_mode text, p_topic text, p_difficulty text, p_count integer, p_day text
) RETURNS SETOF public.questions LANGUAGE sql VOLATILE SET search_path = '' AS $$
  SELECT q.* FROM public.questions q
  WHERE p_user_id IS NOT NULL AND p_mode IN ('quiz','daily_challenge','practice_mistakes')
    AND q.review_status='approved' AND q.type IN ('multiple_choice','true_false','fill_blank')
    AND (nullif(p_topic,'') IS NULL OR q.topic=p_topic)
    AND (nullif(p_difficulty,'') IS NULL OR q.difficulty=p_difficulty)
    AND ((q.type='fill_blank' AND q.fill_blank_options IS NOT NULL AND q.correct_fill_blank_index IS NOT NULL)
      OR (q.type<>'fill_blank' AND q.options IS NOT NULL AND q.correct_option_id IS NOT NULL))
    AND (p_mode<>'practice_mistakes' OR EXISTS (
      SELECT 1 FROM public.user_answers a WHERE a.user_id=p_user_id AND a.question_id=q.id AND NOT a.is_correct
    ))
  ORDER BY CASE WHEN p_mode='daily_challenge' THEN md5(coalesce(p_day,'') || q.id::text) ELSE random()::text END
  LIMIT greatest(1,least(coalesce(p_count,10),50))
$$;
REVOKE ALL ON FUNCTION public.select_quest_questions(uuid,text,text,text,integer,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.select_quest_questions(uuid,text,text,text,integer,text) TO service_role;
