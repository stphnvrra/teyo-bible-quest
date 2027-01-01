-- Fixed, published snapshots. Assignment is an explicit administrative operation.
CREATE TABLE public.fixed_quest_levels (
  mode text NOT NULL CHECK (mode IN ('quiz','matching')),
  level integer NOT NULL CHECK (level > 0),
  assignment_version integer NOT NULL DEFAULT 1 CHECK (assignment_version > 0),
  published_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (mode,level)
);
CREATE TABLE public.fixed_quest_items (
  mode text NOT NULL,
  level integer NOT NULL,
  position integer NOT NULL CHECK (position > 0),
  source_question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  source_pair_index integer,
  content jsonb NOT NULL,
  content_key text NOT NULL,
  PRIMARY KEY (mode,level,position),
  UNIQUE (mode,content_key),
  FOREIGN KEY (mode,level) REFERENCES public.fixed_quest_levels(mode,level) ON DELETE RESTRICT,
  CHECK ((mode='quiz' AND source_pair_index IS NULL) OR (mode='matching' AND source_pair_index > 0))
);
CREATE UNIQUE INDEX fixed_quest_quiz_source_idx ON public.fixed_quest_items(source_question_id) WHERE mode='quiz';
ALTER TABLE public.fixed_quest_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixed_quest_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fixed_quest_levels, public.fixed_quest_items FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.fixed_quest_levels, public.fixed_quest_items TO service_role;
ALTER TABLE public.quest_progress DROP CONSTRAINT quest_progress_level_check;
ALTER TABLE public.quest_progress ADD CONSTRAINT quest_progress_level_check CHECK (level > 0);

CREATE FUNCTION public.fixed_quest_match_key(p_text text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
  SELECT regexp_replace(trim(regexp_replace(lower(CASE WHEN current_setting('server_encoding')='UTF8' THEN normalize(p_text,NFKC) ELSE p_text END),'[^[:alnum:]]+',' ','g')),'^(the|an|a) ','')
$$;

-- A stable source order and normalized content keys prevent duplicate assignments.
CREATE FUNCTION public.fixed_quest_candidates(p_mode text)
RETURNS TABLE(source_question_id uuid, source_pair_index integer, content_key text, content jsonb, sort_order bigint)
LANGUAGE plpgsql STABLE SET search_path='' AS $$
BEGIN
  IF p_mode='quiz' THEN
    RETURN QUERY
    WITH normalized AS (
      SELECT q.*, lower(regexp_replace(trim(q.question_text),'[[:space:]]+',' ','g')) AS norm
      FROM public.questions q
      WHERE q.review_status='approved' AND q.type IN ('multiple_choice','true_false','fill_blank')
        AND NOT EXISTS (SELECT 1 FROM public.fixed_quest_items i WHERE i.mode='quiz' AND i.source_question_id=q.id)
        AND nullif(trim(q.question_text),'') IS NOT NULL
        AND nullif(trim(q.explanation),'') IS NOT NULL AND nullif(trim(q.scripture_reference),'') IS NOT NULL
        AND lower(trim(q.scripture_reference)) NOT IN ('canonical','tradition','psalm titles')
        AND CASE WHEN q.type='fill_blank' THEN
          CASE WHEN jsonb_typeof(q.fill_blank_options)='array' THEN
            jsonb_array_length(q.fill_blank_options)>=2 AND q.correct_fill_blank_index BETWEEN 0 AND jsonb_array_length(q.fill_blank_options)-1
          ELSE false END
        ELSE CASE WHEN jsonb_typeof(q.options)='array' THEN
          jsonb_array_length(q.options)>=2 AND EXISTS(SELECT 1 FROM jsonb_array_elements(q.options) o WHERE o->>'id'=q.correct_option_id)
          ELSE false END END
    ), dedup AS (
      SELECT DISTINCT ON (n.norm) n.* FROM normalized n ORDER BY n.norm,n.id
    ), ranked AS (
      SELECT d.*, CASE d.difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END AS difficulty_rank,
        row_number() OVER (PARTITION BY d.difficulty,d.testament,d.book ORDER BY d.id) AS book_rank
      FROM dedup d
    )
    SELECT r.id,NULL::integer,'q:'||md5(r.norm),to_jsonb(q),
      row_number() OVER (ORDER BY r.difficulty_rank,r.book_rank,r.testament,r.book,r.id)
    FROM ranked r JOIN public.questions q ON q.id=r.id;
  ELSIF p_mode='matching' THEN
    RETURN QUERY
    WITH flattened AS (
      SELECT q.id, e.ordinality::integer AS pair_index, trim(e.value->>'left') AS l,trim(e.value->>'right') AS r,
        coalesce(nullif(e.value->>'explanation',''),q.explanation) AS explanation,coalesce(nullif(e.value->>'reference',''),q.scripture_reference) AS reference
      FROM public.questions q CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.match_pairs)='array' THEN q.match_pairs ELSE '[]'::jsonb END
      ) WITH ORDINALITY e(value,ordinality)
      WHERE q.review_status='approved' AND q.type='match_pairs'
        AND jsonb_typeof(e.value->'left')='string' AND jsonb_typeof(e.value->'right')='string'
    ), normalized AS (
      SELECT f.*,public.fixed_quest_match_key(f.l) AS lk,public.fixed_quest_match_key(f.r) AS rk FROM flattened f
    ), dedup AS (
      SELECT DISTINCT ON (n.lk,n.rk) n.* FROM normalized n
      WHERE n.lk<>'' AND n.rk<>'' AND n.lk<>n.rk ORDER BY n.lk,n.rk,n.id,n.pair_index
    )
    SELECT d.id,d.pair_index,'p:'||md5(d.lk||':'||d.rk),
      jsonb_strip_nulls(jsonb_build_object('left',d.l,'right',d.r,'explanation',d.explanation,'reference',d.reference)),
      row_number() OVER (ORDER BY d.id,d.pair_index)
    FROM dedup d;
  END IF;
END $$;

CREATE FUNCTION public.fixed_quest_plan(p_mode text)
RETURNS TABLE(proposed_level integer, "position" integer, source_question_id uuid, source_pair_index integer, content_key text, content jsonb)
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE base integer; boards jsonb := '[]'; c record; board jsonb; item jsonb; lk text; rk text; b integer; placed boolean; n integer; lvl integer;
BEGIN
  SELECT coalesce(max(l.level),0) INTO base FROM public.fixed_quest_levels l WHERE l.mode=p_mode;
  IF p_mode='quiz' THEN
    RETURN QUERY
    WITH pending AS (
      SELECT candidate.*,row_number() OVER (ORDER BY candidate.sort_order) AS rn, count(*) OVER () AS total
      FROM public.fixed_quest_candidates('quiz') candidate
      WHERE NOT EXISTS (SELECT 1 FROM public.fixed_quest_items i WHERE i.mode='quiz' AND i.content_key=candidate.content_key)
    )
    SELECT CASE WHEN p.rn <= (p.total/10)*10 THEN base+1+((p.rn-1)/10)::integer END,
      CASE WHEN p.rn <= (p.total/10)*10 THEN (1+(p.rn-1)%10)::integer END,
      p.source_question_id,p.source_pair_index,p.content_key,p.content FROM pending p ORDER BY p.rn;
  ELSIF p_mode='matching' THEN
    -- First-fit compatible boards. Neither side may repeat anywhere on a board.
    FOR c IN SELECT v.* FROM public.fixed_quest_candidates('matching') v
      WHERE NOT EXISTS (SELECT 1 FROM public.fixed_quest_items i WHERE i.mode='matching' AND i.content_key=v.content_key)
      ORDER BY v.sort_order
    LOOP
      lk := public.fixed_quest_match_key(c.content->>'left'); rk := public.fixed_quest_match_key(c.content->>'right');
      placed := false;
      IF jsonb_array_length(boards)>0 THEN
        FOR b IN 0..jsonb_array_length(boards)-1 LOOP
          board := boards->b;
          IF jsonb_array_length(board->'items')<6 AND NOT ((board->'keys') ? lk) AND NOT ((board->'keys') ? rk) THEN
            boards := jsonb_set(boards,ARRAY[b::text,'keys'],(board->'keys')||jsonb_build_array(lk,rk));
            boards := jsonb_set(boards,ARRAY[b::text,'items'],(board->'items')||jsonb_build_array(to_jsonb(c)));
            placed := true; EXIT;
          END IF;
        END LOOP;
      END IF;
      IF NOT placed THEN
        boards := boards || jsonb_build_array(jsonb_build_object('keys',jsonb_build_array(lk,rk),'items',jsonb_build_array(to_jsonb(c))));
      END IF;
    END LOOP;
    lvl := base;
    FOR board IN SELECT value FROM jsonb_array_elements(boards) LOOP
      IF jsonb_array_length(board->'items')=6 THEN lvl := lvl+1; END IF;
      n := 0;
      FOR item IN SELECT value FROM jsonb_array_elements(board->'items') LOOP
        n := n+1;
        proposed_level := CASE WHEN jsonb_array_length(board->'items')=6 THEN lvl END;
        "position" := CASE WHEN proposed_level IS NOT NULL THEN n END;
        source_question_id := (item->>'source_question_id')::uuid;
        source_pair_index := (item->>'source_pair_index')::integer;
        content_key := item->>'content_key'; content := item->'content';
        RETURN NEXT;
      END LOOP;
    END LOOP;
  END IF;
END $$;

CREATE FUNCTION public.select_fixed_quest_items(p_mode text,p_level integer)
RETURNS TABLE("position" integer,content jsonb)
LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT i.position,i.content FROM public.fixed_quest_items i
  WHERE i.mode=p_mode AND i.level=p_level ORDER BY i.position
$$;

-- Source counts include approved records only. Matching counts refer to pair entries.
CREATE FUNCTION public.fixed_quest_source_audit(p_mode text) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE total bigint; valid bigint; distinct_count bigint;
BEGIN
  IF p_mode='quiz' THEN
    WITH source AS (
      SELECT CASE WHEN nullif(trim(q.question_text),'') IS NOT NULL
        AND nullif(trim(q.explanation),'') IS NOT NULL
        AND nullif(trim(q.scripture_reference),'') IS NOT NULL
        AND lower(trim(q.scripture_reference)) NOT IN ('canonical','tradition','psalm titles')
        AND CASE WHEN q.type='fill_blank' THEN
          CASE WHEN jsonb_typeof(q.fill_blank_options)='array' THEN
            jsonb_array_length(q.fill_blank_options)>=2 AND q.correct_fill_blank_index BETWEEN 0 AND jsonb_array_length(q.fill_blank_options)-1
          ELSE false END
        ELSE CASE WHEN jsonb_typeof(q.options)='array' THEN
          jsonb_array_length(q.options)>=2 AND EXISTS(SELECT 1 FROM jsonb_array_elements(q.options) o WHERE o->>'id'=q.correct_option_id)
          ELSE false END END
        THEN lower(regexp_replace(trim(q.question_text),'[[:space:]]+',' ','g')) END AS key
      FROM public.questions q WHERE q.review_status='approved' AND q.type IN ('multiple_choice','true_false','fill_blank')
    )
    SELECT count(*),count(key),count(DISTINCT key) INTO total,valid,distinct_count FROM source;
  ELSIF p_mode='matching' THEN
    WITH source AS (
      SELECT CASE WHEN jsonb_typeof(e.value->'left')='string' AND jsonb_typeof(e.value->'right')='string'
        THEN public.fixed_quest_match_key(e.value->>'left') END AS l,
        CASE WHEN jsonb_typeof(e.value->'left')='string' AND jsonb_typeof(e.value->'right')='string'
        THEN public.fixed_quest_match_key(e.value->>'right') END AS r
      FROM public.questions q CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.match_pairs)='array' THEN q.match_pairs ELSE jsonb_build_array(NULL) END
      ) e(value) WHERE q.review_status='approved' AND q.type='match_pairs'
    ), keyed AS (
      SELECT CASE WHEN l<>'' AND r<>'' AND l<>r THEN jsonb_build_array(l,r) END AS key FROM source
    )
    SELECT count(*),count(key),count(DISTINCT key) INTO total,valid,distinct_count FROM keyed;
  ELSE RAISE EXCEPTION 'INVALID_MODE'; END IF;
  RETURN jsonb_build_object('sourceRecords',total,'excludedInvalidSource',total-valid,
    'duplicateSource',valid-distinct_count,'distinctSource',distinct_count);
END $$;

CREATE FUNCTION public.audit_fixed_quest_levels() RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE m text; eligible bigint; assigned bigint; unassigned bigint; proposed bigint; reserve_count bigint;
  published bigint; invalid_levels bigint; duplicates bigint; invalid_content bigint; source_audit jsonb;
  result jsonb := '{}'; all_valid boolean := true;
BEGIN
  FOREACH m IN ARRAY ARRAY['quiz','matching'] LOOP
    SELECT count(*) INTO assigned FROM public.fixed_quest_items i WHERE i.mode=m;
    SELECT count(*),count(DISTINCT p.proposed_level),count(*) FILTER (WHERE p.proposed_level IS NULL)
      INTO unassigned,proposed,reserve_count FROM public.fixed_quest_plan(m) p;
    eligible := assigned + unassigned;
    SELECT count(*) INTO published FROM public.fixed_quest_levels l WHERE l.mode=m;
    SELECT count(*) INTO invalid_levels FROM public.fixed_quest_levels l WHERE l.mode=m AND (
      (SELECT count(*) FROM public.fixed_quest_items i WHERE i.mode=l.mode AND i.level=l.level) <> CASE m WHEN 'quiz' THEN 10 ELSE 6 END
      OR (SELECT coalesce(max(i.position),0) FROM public.fixed_quest_items i WHERE i.mode=l.mode AND i.level=l.level) <> CASE m WHEN 'quiz' THEN 10 ELSE 6 END
      OR (m='matching' AND (SELECT count(DISTINCT k.key) FROM public.fixed_quest_items i
        CROSS JOIN LATERAL (VALUES (public.fixed_quest_match_key(i.content->>'left')),(public.fixed_quest_match_key(i.content->>'right'))) k(key)
        WHERE i.mode=l.mode AND i.level=l.level AND nullif(k.key,'') IS NOT NULL)<>12)
    );
    SELECT count(*)-count(DISTINCT CASE WHEN m='quiz' THEN
      lower(regexp_replace(trim(i.content->>'question_text'),'[[:space:]]+',' ','g'))
      ELSE jsonb_build_array(public.fixed_quest_match_key(i.content->>'left'),
        public.fixed_quest_match_key(i.content->>'right'))::text END)
      INTO duplicates FROM public.fixed_quest_items i WHERE i.mode=m;
    SELECT count(*) INTO invalid_content FROM public.fixed_quest_items i WHERE i.mode=m AND (
      jsonb_typeof(i.content) IS DISTINCT FROM 'object' OR
      CASE WHEN m='quiz' THEN
        (i.content->>'id') IS DISTINCT FROM i.source_question_id::text
        OR nullif(trim(i.content->>'question_text'),'') IS NULL
        OR nullif(trim(i.content->>'explanation'),'') IS NULL
        OR nullif(trim(i.content->>'scripture_reference'),'') IS NULL
        OR lower(trim(i.content->>'scripture_reference')) IN ('canonical','tradition','psalm titles')
      ELSE
        nullif(public.fixed_quest_match_key(i.content->>'left'),'') IS NULL
        OR nullif(public.fixed_quest_match_key(i.content->>'right'),'') IS NULL
        OR public.fixed_quest_match_key(i.content->>'left')=public.fixed_quest_match_key(i.content->>'right')
      END
    );
    all_valid := all_valid AND invalid_levels=0 AND duplicates=0 AND invalid_content=0;
    source_audit := public.fixed_quest_source_audit(m);
    result := result || jsonb_build_object(m,source_audit || jsonb_build_object('eligible',eligible,'assigned',assigned,
      'unassigned',unassigned,'proposedLevels',proposed,'reserve',reserve_count,'publishedLevels',published,
      'invalidPublishedLevels',invalid_levels,'duplicateContent',duplicates,'invalidContent',invalid_content,
      'existingLevelsAffected',0));
  END LOOP;
  RETURN result || jsonb_build_object('valid',all_valid);
END $$;

CREATE FUNCTION public.validate_fixed_quest_levels() RETURNS jsonb
LANGUAGE sql STABLE SET search_path='' AS $$ SELECT public.audit_fixed_quest_levels() $$;

CREATE FUNCTION public.assign_fixed_quest_levels() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(184631721,1);
  WITH plan AS MATERIALIZED (
    SELECT 'quiz'::text AS mode,p.* FROM public.fixed_quest_plan('quiz') p WHERE p.proposed_level IS NOT NULL
    UNION ALL
    SELECT 'matching'::text AS mode,p.* FROM public.fixed_quest_plan('matching') p WHERE p.proposed_level IS NOT NULL
  ), levels AS (
    INSERT INTO public.fixed_quest_levels(mode,level)
    SELECT DISTINCT p.mode,p.proposed_level FROM plan p RETURNING mode,level
  )
  INSERT INTO public.fixed_quest_items(mode,level,position,source_question_id,source_pair_index,content_key,content)
    SELECT p.mode,p.proposed_level,p.position,p.source_question_id,p.source_pair_index,p.content_key,p.content
    FROM plan p;
  -- Freshly populated tables need statistics before the validation anti-joins.
  ANALYZE public.fixed_quest_levels;
  ANALYZE public.fixed_quest_items;
  RETURN public.audit_fixed_quest_levels();
END $$;

-- Starts always use the published snapshot. Previously started rounds remain resumable.
CREATE OR REPLACE FUNCTION public.game_action(p_user_id uuid, p_action text, p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  m text; lvl integer; r public.game_rounds%rowtype; answer jsonb; score_value integer;
  fixed_payload jsonb; passed_level boolean; unlocked boolean := false; xp_total integer; required_score integer := 80;
BEGIN
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'INVALID_USER'; END IF;
  IF p_action='start' THEN
    PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));
    m := CASE WHEN p_data->>'kind'='matching' THEN 'matching' ELSE coalesce(p_data->>'mode','quiz') END;
    IF m NOT IN ('quiz','matching','daily_challenge','practice_mistakes') THEN RAISE EXCEPTION 'INVALID_LEVEL'; END IF;
    IF p_data->>'kind' IS DISTINCT FROM (CASE WHEN m='matching' THEN 'matching' ELSE 'quiz' END)
      THEN RAISE EXCEPTION 'INVALID_ROUND'; END IF;
    lvl := coalesce((p_data->>'level')::integer,1);
    IF lvl < 1 OR (m IN ('quiz','matching') AND NOT EXISTS (
      SELECT 1 FROM public.fixed_quest_levels WHERE mode=m AND level=lvl
    )) OR (m NOT IN ('quiz','matching') AND lvl>5) OR (lvl>1 AND NOT EXISTS (
      SELECT 1 FROM public.quest_progress WHERE user_id=p_user_id AND mode=m AND level=lvl-1 AND passed
    )) THEN RAISE EXCEPTION 'LEVEL_LOCKED'; END IF;
    IF m IN ('quiz','matching') THEN
      SELECT jsonb_agg(CASE WHEN m='quiz' THEN i.content ELSE
        i.content || jsonb_build_object('leftId',gen_random_uuid(),'rightId',gen_random_uuid()) END ORDER BY i.position)
      INTO fixed_payload FROM public.fixed_quest_items i WHERE i.mode=m AND i.level=lvl;
      IF jsonb_array_length(coalesce(fixed_payload,'[]'::jsonb)) <> (CASE WHEN m='quiz' THEN 10 ELSE 6 END)
        THEN RAISE EXCEPTION 'INVALID_ROUND'; END IF;
      p_data := p_data || jsonb_build_object('payload',fixed_payload);
    END IF;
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
      'score',score_value,'nextLevel',CASE WHEN passed_level AND NOT coalesce(unlocked,false) AND (
        (r.quest_mode IN ('quiz','matching') AND EXISTS (SELECT 1 FROM public.fixed_quest_levels l WHERE l.mode=r.quest_mode AND l.level=r.quest_level+1))
        OR (r.quest_mode NOT IN ('quiz','matching') AND r.quest_level<5)
      ) THEN r.quest_level+1 ELSE NULL END);
    UPDATE public.game_rounds SET quest_result=answer WHERE session_id=r.session_id;
  END IF;
  RETURN answer;
END $$;

CREATE OR REPLACE FUNCTION public.quest_start(p_user_id uuid, p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE m text; lvl integer; sid uuid; started jsonb;
BEGIN
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'INVALID_USER'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));
  m := CASE WHEN p_data->>'kind'='matching' THEN 'matching' ELSE coalesce(p_data->>'mode','quiz') END;
  lvl := coalesce((p_data->>'level')::integer,1);
  IF m NOT IN ('quiz','matching','daily_challenge','practice_mistakes') OR lvl<1
    OR (m IN ('quiz','matching') AND NOT EXISTS (SELECT 1 FROM public.fixed_quest_levels WHERE mode=m AND level=lvl))
    OR (m NOT IN ('quiz','matching') AND lvl>5)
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


CREATE OR REPLACE FUNCTION public.quest_action(p_user_id uuid, p_action text, p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.game_rounds%rowtype; k text; selected text; previous text; answer jsonb; xp integer;
BEGIN
  SELECT * INTO r FROM public.game_rounds WHERE session_id=(p_data->>'sessionId')::uuid AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND OR (p_data ? 'kind' AND r.kind <> p_data->>'kind') THEN RAISE EXCEPTION 'ROUND_NOT_FOUND'; END IF;
  IF r.challenge_date IS NOT NULL AND r.challenge_date <> (now() AT TIME ZONE 'UTC')::date
    THEN RAISE EXCEPTION 'ROUND_FINISHED'; END IF;
  SELECT coalesce(total_xp,0) INTO xp FROM public.user_stats WHERE user_id=p_user_id;
  IF p_action='complete' AND r.quest_result IS NOT NULL THEN
    answer := (r.quest_result - 'unlockedLevel' - 'nextLevel') || jsonb_build_object('totalXp',coalesce(xp,0),'completionBonus',0,'achievementXp',0,'achievements','[]'::jsonb);
    IF coalesce((answer->>'passed')::boolean,false) AND ((r.quest_mode IN ('quiz','matching') AND EXISTS (
      SELECT 1 FROM public.fixed_quest_levels l WHERE l.mode=r.quest_mode AND l.level=r.quest_level+1
    )) OR (r.quest_mode NOT IN ('quiz','matching') AND r.quest_level<5)) THEN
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
  -- Serialize completions of different rounds at the same level. The inner
  -- scoring function reads this row to determine whether the pass is new.
  IF p_action='complete' AND r.quest_level IS NOT NULL THEN
    PERFORM 1 FROM public.quest_progress
      WHERE user_id=p_user_id AND mode=r.quest_mode AND level=r.quest_level FOR UPDATE;
  END IF;
  answer := public.game_action(p_user_id,p_action,p_data || jsonb_build_object('kind',r.kind));
  -- Preserve the inner function's first-pass signal before setting the
  -- navigation destination, which is also available on replays.
  IF p_action='complete' AND coalesce((answer->>'passed')::boolean,false)
     AND (answer->>'nextLevel') IS NOT NULL THEN
    answer := answer || jsonb_build_object('unlockedLevel',(answer->>'nextLevel')::integer);
  END IF;
  IF p_action='complete' AND coalesce((answer->>'passed')::boolean,false) AND ((r.quest_mode IN ('quiz','matching') AND EXISTS (
      SELECT 1 FROM public.fixed_quest_levels l WHERE l.mode=r.quest_mode AND l.level=r.quest_level+1
    )) OR (r.quest_mode NOT IN ('quiz','matching') AND r.quest_level<5)) THEN
    answer := answer || jsonb_build_object('nextLevel',r.quest_level+1);
  END IF;
  RETURN answer;
END $$;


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



REVOKE ALL ON FUNCTION public.fixed_quest_match_key(text),public.fixed_quest_candidates(text),
  public.fixed_quest_plan(text),public.fixed_quest_source_audit(text),public.select_fixed_quest_items(text,integer),public.audit_fixed_quest_levels(),
  public.validate_fixed_quest_levels(),public.assign_fixed_quest_levels(),public.game_action(uuid,text,jsonb),
  public.quest_start(uuid,jsonb),public.quest_action(uuid,text,jsonb),public.quest_overview(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fixed_quest_match_key(text),public.fixed_quest_candidates(text),
  public.fixed_quest_plan(text),public.fixed_quest_source_audit(text),public.select_fixed_quest_items(text,integer),public.audit_fixed_quest_levels(),
  public.validate_fixed_quest_levels(),public.assign_fixed_quest_levels(),public.game_action(uuid,text,jsonb),
  public.quest_start(uuid,jsonb),public.quest_action(uuid,text,jsonb),public.quest_overview(uuid) TO service_role;
