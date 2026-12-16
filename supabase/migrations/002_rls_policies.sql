-- Bible Quest - Row Level Security Policies
-- Run after 001_initial_schema.sql

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_challenge_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE matching_sessions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PROFILES POLICIES
-- ============================================

-- Users can read their own profile
CREATE POLICY "Users can read own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Users can insert their own profile (during registration)
CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Admins can read all profiles
CREATE POLICY "Admins can read all profiles" ON profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- QUESTIONS POLICIES
-- ============================================

-- Anyone can read approved questions
CREATE POLICY "Anyone can read approved questions" ON questions
    FOR SELECT USING (review_status = 'approved');

-- Admins can read all questions
CREATE POLICY "Admins can read all questions" ON questions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- Admins can insert questions
CREATE POLICY "Admins can insert questions" ON questions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- Admins can update questions
CREATE POLICY "Admins can update questions" ON questions
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- Admins can delete questions
CREATE POLICY "Admins can delete questions" ON questions
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- QUIZ SESSIONS POLICIES
-- ============================================

-- Users can read their own quiz sessions
CREATE POLICY "Users can read own quiz sessions" ON quiz_sessions
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own quiz sessions
CREATE POLICY "Users can insert own quiz sessions" ON quiz_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own quiz sessions (e.g., mark as completed)
CREATE POLICY "Users can update own quiz sessions" ON quiz_sessions
    FOR UPDATE USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Admins can read all quiz sessions
CREATE POLICY "Admins can read all quiz sessions" ON quiz_sessions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- USER ANSWERS POLICIES
-- ============================================

-- Users can read their own answers
CREATE POLICY "Users can read own answers" ON user_answers
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own answers
CREATE POLICY "Users can insert own answers" ON user_answers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can read all answers
CREATE POLICY "Admins can read all answers" ON user_answers
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- USER STATS POLICIES
-- ============================================

-- Users can read their own stats
CREATE POLICY "Users can read own stats" ON user_stats
    FOR SELECT USING (auth.uid() = user_id);

-- Users can update their own stats
CREATE POLICY "Users can update own stats" ON user_stats
    FOR UPDATE USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can insert their own stats (via trigger/function)
CREATE POLICY "Users can insert own stats" ON user_stats
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can read all stats
CREATE POLICY "Admins can read all stats" ON user_stats
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- ACHIEVEMENTS POLICIES
-- ============================================

-- Anyone can read achievements (they're public definitions)
CREATE POLICY "Anyone can read achievements" ON achievements
    FOR SELECT USING (true);

-- Admins can manage achievements
CREATE POLICY "Admins can insert achievements" ON achievements
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

CREATE POLICY "Admins can update achievements" ON achievements
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

CREATE POLICY "Admins can delete achievements" ON achievements
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- USER ACHIEVEMENTS POLICIES
-- ============================================

-- Users can read their own achievements
CREATE POLICY "Users can read own achievements" ON user_achievements
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own achievements (via server function)
CREATE POLICY "Users can insert own achievements" ON user_achievements
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can read all user achievements
CREATE POLICY "Admins can read all user achievements" ON user_achievements
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- DAILY CHALLENGES POLICIES
-- ============================================

-- Anyone can read daily challenges (for the current day)
CREATE POLICY "Anyone can read daily challenges" ON daily_challenges
    FOR SELECT USING (true);

-- Admins can manage daily challenges
CREATE POLICY "Admins can insert daily challenges" ON daily_challenges
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

CREATE POLICY "Admins can update daily challenges" ON daily_challenges
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- DAILY CHALLENGE COMPLETIONS POLICIES
-- ============================================

-- Users can read their own completions
CREATE POLICY "Users can read own challenge completions" ON daily_challenge_completions
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own completions
CREATE POLICY "Users can insert own challenge completions" ON daily_challenge_completions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can read all completions
CREATE POLICY "Admins can read all challenge completions" ON daily_challenge_completions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- MATCHING SESSIONS POLICIES
-- ============================================

-- Users can read their own matching sessions
CREATE POLICY "Users can read own matching sessions" ON matching_sessions
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own matching sessions
CREATE POLICY "Users can insert own matching sessions" ON matching_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own matching sessions
CREATE POLICY "Users can update own matching sessions" ON matching_sessions
    FOR UPDATE USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Admins can read all matching sessions
CREATE POLICY "Admins can read all matching sessions" ON matching_sessions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- ============================================
-- FUNCTION FOR ADMIN CHECK
-- ============================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND is_admin = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;