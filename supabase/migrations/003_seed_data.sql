-- Bible Quest - Seed Data
-- Run after 001_initial_schema.sql and 002_rls_policies.sql

-- ============================================
-- SEED ACHIEVEMENTS
-- ============================================

INSERT INTO achievements (id, name, description, icon, xp_reward, criteria_type, criteria_value, criteria_topic) VALUES
-- First steps
('a0000001-0000-0000-0000-000000000001', 'First Lesson', 'Complete your first quiz', 'play-circle', 50, 'first_lesson', 1, NULL),
('a0000002-0000-0000-0000-000000000002', 'Getting Started', 'Complete 5 quizzes', 'play-circle', 100, 'first_lesson', 5, NULL),

-- Correct answers
('a0000003-0000-0000-0000-000000000003', 'Sharp Mind', 'Answer 10 questions correctly', 'check-circle', 100, 'correct_answers', 10, NULL),
('a0000004-0000-0000-0000-000000000004', 'Scholar', 'Answer 50 questions correctly', 'check-circle', 250, 'correct_answers', 50, NULL),
('a0000005-0000-0000-0000-000000000005', 'Sage', 'Answer 100 questions correctly', 'check-circle', 500, 'correct_answers', 100, NULL),
('a0000006-0000-0000-0000-000000000006', 'Master', 'Answer 500 questions correctly', 'check-circle', 1000, 'correct_answers', 500, NULL),

-- Streaks
('a0000007-0000-0000-0000-000000000007', 'Daily Devotion', 'Maintain a 7-day streak', 'flame', 200, 'streak', 7, NULL),
('a0000008-0000-0000-0000-000000000008', 'Faithful', 'Maintain a 30-day streak', 'flame', 500, 'streak', 30, NULL),
('a0000009-0000-0000-0000-000000000009', 'Unstoppable', 'Maintain a 100-day streak', 'flame', 2000, 'streak', 100, NULL),

-- Topic explorers
('a0000010-0000-0000-0000-000000000010', 'Gospel Explorer', 'Complete 10 Gospel quizzes', 'heart', 200, 'topic_explorer', 10, 'gospels'),
('a0000011-0000-0000-0000-000000000011', 'Old Testament Explorer', 'Complete 10 Old Testament quizzes', 'book-open', 200, 'topic_explorer', 10, 'old-testament'),
('a0000012-0000-0000-0000-000000000012', 'Character Study', 'Complete 10 Character quizzes', 'users', 200, 'topic_explorer', 10, 'characters'),
('a0000013-0000-0000-0000-000000000013', 'Event Historian', 'Complete 10 Events quizzes', 'sparkles', 200, 'topic_explorer', 10, 'events'),
('a0000014-0000-0000-0000-000000000014', 'Verse Master', 'Complete 10 Verse quizzes', 'quote', 200, 'topic_explorer', 10, 'verses'),
('a0000015-0000-0000-0000-000000000015', 'Parable Student', 'Complete 10 Parable quizzes', 'lightbulb', 200, 'topic_explorer', 10, 'parables'),

-- Perfect rounds
('a0000016-0000-0000-0000-000000000016', 'Perfect Score', 'Get 100% on a quiz', 'award', 100, 'perfect_round', 1, NULL),
('a0000017-0000-0000-0000-000000000017', 'Perfectionist', 'Get 100% on 5 quizzes', 'award', 500, 'perfect_round', 5, NULL),

-- Level achievements
('a0000018-0000-0000-0000-000000000018', 'Level 5', 'Reach level 5', 'star', 500, 'level_reached', 5, NULL),
('a0000019-0000-0000-0000-000000000019', 'Level 10', 'Reach level 10', 'star', 1000, 'level_reached', 10, NULL),
('a0000020-0000-0000-0000-000000000020', 'Level 25', 'Reach level 25', 'star', 5000, 'level_reached', 25, NULL)

ON CONFLICT (id) DO NOTHING;

-- ============================================
-- FUNCTION: Create user stats on profile creation
-- ============================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_stats (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user_stats when a new profile is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Also create user_stats when profile is created (for existing users)
CREATE OR REPLACE FUNCTION handle_new_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_stats (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_profile_created ON profiles;
CREATE TRIGGER on_profile_created
    AFTER INSERT ON profiles
    FOR EACH ROW EXECUTE FUNCTION handle_new_profile();

-- ============================================
-- FUNCTION: Update user stats after quiz completion
-- ============================================

CREATE OR REPLACE FUNCTION update_user_stats_after_quiz(
    p_user_id UUID,
    p_correct INTEGER,
    p_total INTEGER,
    p_xp_earned INTEGER
)
RETURNS VOID AS $$
DECLARE
    v_current_streak INTEGER;
    v_longest_streak INTEGER;
    v_last_activity DATE;
    v_new_streak INTEGER;
BEGIN
    -- Get current stats
    SELECT current_streak, longest_streak, last_activity_date
    INTO v_current_streak, v_longest_streak, v_last_activity
    FROM user_stats
    WHERE user_id = p_user_id;

    -- Calculate new streak
    IF v_last_activity IS NULL OR v_last_activity < CURRENT_DATE - INTERVAL '1 day' THEN
        -- Missed a day or first time
        v_new_streak := 1;
    ELSIF v_last_activity = CURRENT_DATE - INTERVAL '1 day' THEN
        -- Continued streak
        v_new_streak := v_current_streak + 1;
    ELSE
        -- Same day (already played today)
        v_new_streak := v_current_streak;
    END IF;

    -- Update stats
    UPDATE user_stats
    SET
        total_xp = total_xp + p_xp_earned,
        total_quizzes = total_quizzes + 1,
        total_correct = total_correct + p_correct,
        total_questions = total_questions + p_total,
        current_streak = v_new_streak,
        longest_streak = GREATEST(v_longest_streak, v_new_streak),
        last_activity_date = CURRENT_DATE,
        level = CASE
            WHEN total_xp + p_xp_earned >= 11000 THEN 10
            WHEN total_xp + p_xp_earned >= 8000 THEN 9
            WHEN total_xp + p_xp_earned >= 5500 THEN 8
            WHEN total_xp + p_xp_earned >= 3500 THEN 7
            WHEN total_xp + p_xp_earned >= 2000 THEN 6
            WHEN total_xp + p_xp_earned >= 1000 THEN 5
            WHEN total_xp + p_xp_earned >= 500 THEN 4
            WHEN total_xp + p_xp_earned >= 250 THEN 3
            WHEN total_xp + p_xp_earned >= 100 THEN 2
            ELSE 1
        END,
        updated_at = NOW()
    WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- FUNCTION: Check and award achievements
-- ============================================

CREATE OR REPLACE FUNCTION check_and_award_achievements(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
    v_achievement RECORD;
    v_stats RECORD;
    v_topic_count INTEGER;
BEGIN
    -- Get user stats
    SELECT * INTO v_stats FROM user_stats WHERE user_id = p_user_id;

    -- Check each achievement
    FOR v_achievement IN SELECT * FROM achievements LOOP
        -- Skip if already earned
        IF EXISTS (
            SELECT 1 FROM user_achievements
            WHERE user_id = p_user_id AND achievement_id = v_achievement.id
        ) THEN
            CONTINUE;
        END IF;

        -- Check criteria
        CASE v_achievement.criteria_type
            WHEN 'first_lesson' THEN
                IF v_stats.total_quizzes >= v_achievement.criteria_value THEN
                    INSERT INTO user_achievements (user_id, achievement_id)
                    VALUES (p_user_id, v_achievement.id);
                END IF;

            WHEN 'correct_answers' THEN
                IF v_stats.total_correct >= v_achievement.criteria_value THEN
                    INSERT INTO user_achievements (user_id, achievement_id)
                    VALUES (p_user_id, v_achievement.id);
                END IF;

            WHEN 'streak' THEN
                IF v_stats.current_streak >= v_achievement.criteria_value THEN
                    INSERT INTO user_achievements (user_id, achievement_id)
                    VALUES (p_user_id, v_achievement.id);
                END IF;

            WHEN 'topic_explorer' THEN
                SELECT COUNT(DISTINCT q.topic) INTO v_topic_count
                FROM quiz_sessions qs
                JOIN questions q ON q.id = ANY(
                    SELECT question_id FROM user_answers
                    WHERE session_id = qs.id AND is_correct = true
                )
                WHERE qs.user_id = p_user_id
                AND qs.mode = 'quiz'
                AND q.topic = v_achievement.criteria_topic;

                IF v_topic_count >= v_achievement.criteria_value THEN
                    INSERT INTO user_achievements (user_id, achievement_id)
                    VALUES (p_user_id, v_achievement.id);
                END IF;

            WHEN 'perfect_round' THEN
                IF EXISTS (
                    SELECT 1 FROM quiz_sessions
                    WHERE user_id = p_user_id
                    AND correct_answers = total_questions
                    AND total_questions > 0
                    AND completed_at IS NOT NULL
                ) THEN
                    -- Check count of perfect rounds
                    IF (
                        SELECT COUNT(*) FROM quiz_sessions
                        WHERE user_id = p_user_id
                        AND correct_answers = total_questions
                        AND total_questions > 0
                        AND completed_at IS NOT NULL
                    ) >= v_achievement.criteria_value THEN
                        INSERT INTO user_achievements (user_id, achievement_id)
                        VALUES (p_user_id, v_achievement.id);
                    END IF;
                END IF;

            WHEN 'level_reached' THEN
                IF (
                    SELECT level FROM user_stats WHERE user_id = p_user_id
                ) >= v_achievement.criteria_value THEN
                    INSERT INTO user_achievements (user_id, achievement_id)
                    VALUES (p_user_id, v_achievement.id);
                END IF;
        END CASE;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;