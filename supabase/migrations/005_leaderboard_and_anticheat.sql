-- Bible Quest - Live Global TEYO Leaderboard & Anti-Cheat Migration
-- Safe migration: preserves all existing profiles, user_stats, XP, levels, streaks, and quiz history.

-- ============================================
-- 1. PROFILES: LEADERBOARD CONSENT & VISIBILITY
-- ============================================
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS leaderboard_opted_in BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS leaderboard_consent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS leaderboard_notice_seen BOOLEAN NOT NULL DEFAULT FALSE;

-- Partial index for fast opted-in player lookups
CREATE INDEX IF NOT EXISTS idx_profiles_leaderboard_opted_in
  ON profiles(id)
  WHERE leaderboard_opted_in = TRUE;

-- ============================================
-- 2. SAFE BACKFILL FOR EXISTING ACCOUNTS
-- ============================================
-- Ensure every existing auth.users row has a profile (no duplicates)
INSERT INTO profiles (id, username, display_name, email)
SELECT
  u.id,
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data->>'username'), ''),
    'player_' || REPLACE(LEFT(u.id::TEXT, 8), '-', '')
  ),
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data->>'display_name'), ''),
    NULLIF(TRIM(u.raw_user_meta_data->>'username'), ''),
    'Player'
  ),
  u.email
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM profiles p WHERE p.id = u.id
)
ON CONFLICT (id) DO NOTHING;

-- Ensure every profile has a user_stats row (preserves existing stats)
INSERT INTO user_stats (user_id, total_xp, level, current_streak, longest_streak, total_quizzes, total_correct, total_questions)
SELECT p.id, 0, 1, 0, 0, 0, 0, 0
FROM profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM user_stats us WHERE us.user_id = p.id
)
ON CONFLICT (user_id) DO NOTHING;

-- Trigger to automatically create profile & user_stats for new auth.users if not already created
CREATE OR REPLACE FUNCTION public.handle_new_user_stats()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_stats (user_id, total_xp, level, current_streak, longest_streak, total_quizzes, total_correct, total_questions)
  VALUES (NEW.id, 0, 1, 0, 0, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_profile_created_init_stats ON profiles;
CREATE TRIGGER on_profile_created_init_stats
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_stats();

-- ============================================
-- 3. INDEXES & ANTI-CHEAT CONSTRAINTS
-- ============================================
-- Efficient index for leaderboard ranking by total_xp DESC
CREATE INDEX IF NOT EXISTS idx_user_stats_total_xp_desc
  ON user_stats(total_xp DESC, user_id ASC);

-- Prevent duplicate XP awards for the same question in a quiz session
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_user_answers_session_question'
  ) THEN
    ALTER TABLE user_answers
      ADD CONSTRAINT uq_user_answers_session_question UNIQUE (session_id, question_id);
  END IF;
END $$;

-- Track whether XP has been finalized for a quiz_session
ALTER TABLE quiz_sessions
  ADD COLUMN IF NOT EXISTS xp_finalized BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================
-- 4. LOCK DOWN USER_STATS RLS (ANTI-CHEAT)
-- ============================================
-- Users must NEVER be able to directly UPDATE their own total_xp or level from the client.
DROP POLICY IF EXISTS "Users can update own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can insert own stats" ON user_stats;

-- Only allow reading own stats (leaderboard uses SECURITY DEFINER RPC)
DROP POLICY IF EXISTS "Users can read own stats" ON user_stats;
CREATE POLICY "Users can read own stats" ON user_stats
  FOR SELECT USING (auth.uid() = user_id);

-- ============================================
-- 5. XP AUDIT LOG FOR ADMIN CORRECTIONS
-- ============================================
CREATE TABLE IF NOT EXISTS xp_audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  target_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  previous_xp INTEGER NOT NULL,
  new_xp INTEGER NOT NULL,
  delta_xp INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE xp_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read xp audit log" ON xp_audit_log;
CREATE POLICY "Admins can read xp audit log" ON xp_audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = TRUE
    )
  );

-- ============================================
-- 6. SERVER-SIDE RPC: ATOMIC XP AWARD
-- ============================================
CREATE OR REPLACE FUNCTION public.award_user_xp(
  p_user_id UUID,
  p_xp_delta INTEGER,
  p_correct_delta INTEGER DEFAULT 0,
  p_questions_delta INTEGER DEFAULT 0,
  p_quizzes_delta INTEGER DEFAULT 0
)
RETURNS TABLE (
  new_total_xp INTEGER,
  new_level INTEGER
) AS $$
DECLARE
  v_total_xp INTEGER;
  v_level INTEGER;
BEGIN
  IF p_xp_delta < 0 THEN
    RAISE EXCEPTION 'XP delta cannot be negative';
  END IF;

  INSERT INTO user_stats (user_id, total_xp, level, total_correct, total_questions, total_quizzes)
  VALUES (p_user_id, 0, 1, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE user_stats
  SET
    total_xp = total_xp + p_xp_delta,
    total_correct = total_correct + GREATEST(p_correct_delta, 0),
    total_questions = total_questions + GREATEST(p_questions_delta, 0),
    total_quizzes = total_quizzes + GREATEST(p_quizzes_delta, 0),
    last_activity_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE user_id = p_user_id
  RETURNING total_xp INTO v_total_xp;

  -- Compute level using the same thresholds as the application
  v_level := CASE
    WHEN v_total_xp >= 11000 THEN 10
    WHEN v_total_xp >= 8000 THEN 9
    WHEN v_total_xp >= 5500 THEN 8
    WHEN v_total_xp >= 3500 THEN 7
    WHEN v_total_xp >= 2000 THEN 6
    WHEN v_total_xp >= 1000 THEN 5
    WHEN v_total_xp >= 500 THEN 4
    WHEN v_total_xp >= 250 THEN 3
    WHEN v_total_xp >= 100 THEN 2
    ELSE 1
  END;

  UPDATE user_stats
  SET level = v_level
  WHERE user_id = p_user_id;

  RETURN QUERY SELECT v_total_xp, v_level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. SERVER-SIDE RPC: ADMIN XP ADJUSTMENT
-- ============================================
CREATE OR REPLACE FUNCTION public.admin_adjust_xp(
  p_target_user_id UUID,
  p_delta_xp INTEGER,
  p_reason TEXT
)
RETURNS TABLE (
  previous_xp INTEGER,
  new_xp INTEGER,
  new_level INTEGER
) AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_is_admin BOOLEAN;
  v_prev_xp INTEGER;
  v_new_xp INTEGER;
  v_level INTEGER;
BEGIN
  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT is_admin INTO v_is_admin FROM profiles WHERE id = v_admin_id;
  IF NOT COALESCE(v_is_admin, FALSE) THEN
    RAISE EXCEPTION 'Administrator authorization required';
  END IF;

  IF p_reason IS NULL OR LENGTH(TRIM(p_reason)) < 3 THEN
    RAISE EXCEPTION 'Audit reason is required';
  END IF;

  SELECT total_xp INTO v_prev_xp FROM user_stats WHERE user_id = p_target_user_id FOR UPDATE;
  IF v_prev_xp IS NULL THEN
    RAISE EXCEPTION 'Target user stats not found';
  END IF;

  v_new_xp := GREATEST(v_prev_xp + p_delta_xp, 0);

  v_level := CASE
    WHEN v_new_xp >= 11000 THEN 10
    WHEN v_new_xp >= 8000 THEN 9
    WHEN v_new_xp >= 5500 THEN 8
    WHEN v_new_xp >= 3500 THEN 7
    WHEN v_new_xp >= 2000 THEN 6
    WHEN v_new_xp >= 1000 THEN 5
    WHEN v_new_xp >= 500 THEN 4
    WHEN v_new_xp >= 250 THEN 3
    WHEN v_new_xp >= 100 THEN 2
    ELSE 1
  END;

  UPDATE user_stats
  SET total_xp = v_new_xp, level = v_level, updated_at = NOW()
  WHERE user_id = p_target_user_id;

  INSERT INTO xp_audit_log (target_user_id, admin_user_id, previous_xp, new_xp, delta_xp, reason)
  VALUES (p_target_user_id, v_admin_id, v_prev_xp, v_new_xp, v_new_xp - v_prev_xp, TRIM(p_reason));

  RETURN QUERY SELECT v_prev_xp, v_new_xp, v_level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 8. SERVER-SIDE RPC: PAGINATED LEADERBOARD
-- ============================================
-- Returns ONLY public fields (rank, display_name, avatar_url, total_xp, is_current_user).
-- Never exposes user_id, email, username, or private data.
-- Uses RANK() for consistent tie-ranking.
CREATE OR REPLACE FUNCTION public.get_leaderboard_page(
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_opted_in BOOLEAN := FALSE;
  v_notice_seen BOOLEAN := FALSE;
  v_total INTEGER := 0;
  v_entries JSONB := '[]'::JSONB;
  v_my_entry JSONB := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT leaderboard_opted_in, leaderboard_notice_seen
  INTO v_opted_in, v_notice_seen
  FROM profiles
  WHERE id = v_uid;

  WITH ranked AS (
    SELECT
      p.id,
      COALESCE(NULLIF(TRIM(p.display_name), ''), p.username) AS public_name,
      p.avatar_url,
      us.total_xp,
      RANK() OVER (ORDER BY us.total_xp DESC) AS rank_num
    FROM profiles p
    INNER JOIN user_stats us ON us.user_id = p.id
    WHERE p.leaderboard_opted_in = TRUE
  )
  SELECT
    (SELECT COUNT(*) FROM ranked),
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'rank', r.rank_num,
            'displayName', r.public_name,
            'avatarUrl', r.avatar_url,
            'totalXp', r.total_xp,
            'isCurrentUser', (r.id = v_uid)
          )
          ORDER BY r.total_xp DESC, r.public_name ASC
        )
        FROM (
          SELECT * FROM ranked
          ORDER BY total_xp DESC, public_name ASC
          LIMIT GREATEST(1, LEAST(p_limit, 100))
          OFFSET GREATEST(0, p_offset)
        ) r
      ),
      '[]'::JSONB
    ),
    (
      SELECT jsonb_build_object(
        'rank', r.rank_num,
        'displayName', r.public_name,
        'avatarUrl', r.avatar_url,
        'totalXp', r.total_xp,
        'isCurrentUser', TRUE
      )
      FROM ranked r
      WHERE r.id = v_uid
      LIMIT 1
    )
  INTO v_total, v_entries, v_my_entry;

  RETURN jsonb_build_object(
    'entries', v_entries,
    'total', v_total,
    'myEntry', v_my_entry,
    'optedIn', COALESCE(v_opted_in, FALSE),
    'noticeSeen', COALESCE(v_notice_seen, FALSE)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
