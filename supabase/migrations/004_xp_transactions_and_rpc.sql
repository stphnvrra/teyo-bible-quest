-- Bible Quest - XP Transactions and Atomic XP Awarding
-- Migration: 004_xp_transactions_and_rpc.sql

-- Create XP transactions table for idempotent XP awards
CREATE TABLE IF NOT EXISTS xp_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    quiz_attempt_id UUID NOT NULL,
    question_id UUID NOT NULL,
    xp_earned INTEGER NOT NULL CHECK (xp_earned >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (quiz_attempt_id, question_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_xp_transactions_user_id ON xp_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_transactions_quiz_attempt_id ON xp_transactions(quiz_attempt_id);
CREATE INDEX IF NOT EXISTS idx_xp_transactions_question_id ON xp_transactions(question_id);

-- Enable RLS
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;

-- Policies for xp_transactions
CREATE POLICY "Users can read own XP transactions" ON xp_transactions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own XP transactions" ON xp_transactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can read all XP transactions
CREATE POLICY "Admins can read all XP transactions" ON xp_transactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- Create atomic RPC function for awarding XP
CREATE OR REPLACE FUNCTION award_user_xp(
    p_user_id UUID,
    p_quiz_attempt_id UUID,
    p_question_id UUID,
    p_xp_delta INTEGER,
    p_correct_delta INTEGER,
    p_questions_delta INTEGER,
    p_quizzes_delta INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_transaction_id UUID;
    v_current_stats RECORD;
BEGIN
    -- Verify the user exists and is authenticated
    IF p_user_id IS NULL OR p_user_id != auth.uid() THEN
        RAISE EXCEPTION 'Unauthorized: Invalid user ID';
    END IF;

    IF p_xp_delta <= 0 THEN
        RAISE EXCEPTION 'Invalid XP delta: must be positive';
    END IF;

    -- Prevent duplicate XP transactions using unique constraint
    INSERT INTO xp_transactions (
        user_id,
        quiz_attempt_id,
        question_id,
        xp_earned
    )
    VALUES (
        p_user_id,
        p_quiz_attempt_id,
        p_question_id,
        p_xp_delta
    )
    ON CONFLICT (quiz_attempt_id, question_id)
    DO NOTHING
    RETURNING id INTO v_transaction_id;

    -- Only update stats if a new transaction was inserted (no duplicate)
    IF v_transaction_id IS NOT NULL THEN
        -- Get current user stats
        SELECT total_xp, level, total_correct, total_questions, total_quizzes
        INTO v_current_stats
        FROM user_stats
        WHERE user_id = p_user_id;

        -- Calculate new values
        v_new_total_xp := COALESCE(v_current_stats.total_xp, 0) + p_xp_delta;
        
        -- Calculate new level based on XP thresholds
        SELECT GREATEST(l) INTO v_new_level
        FROM (
            SELECT l, threshold FROM (
                VALUES 
                    (1, 0), (2, 100), (3, 250), (4, 500), (5, 1000),
                    (6, 2000), (7, 3500), (8, 5500), (9, 8000), (10, 11000)
            ) AS t(l, threshold)
        ) AS thresholds
        WHERE threshold <= COALESCE((
            SELECT total_xp FROM user_stats WHERE user_id = p_user_id
        ), 0) + p_xp_delta
        ORDER BY threshold DESC
        LIMIT 1;

        -- Update user_stats atomically
        INSERT INTO user_stats (
            user_id,
            total_xp,
            level,
            total_correct,
            total_questions,
            total_quizzes,
            updated_at
        )
        VALUES (
            p_user_id,
            COALESCE((
                SELECT total_xp FROM user_stats WHERE user_id = p_user_id
            ), 0) + p_xp_delta,
            (
                SELECT GREATEST(l) FROM (
                    VALUES 
                        (1, 0), (2, 100), (3, 250), (4, 500), (5, 1000),
                        (6, 2000), (7, 3500), (8, 5500), (9, 8000), (10, 11000)
                ) AS t(l, threshold)
                WHERE threshold <= COALESCE((
                    SELECT total_xp FROM user_stats WHERE user_id = p_user_id
                ), 0) + p_xp_delta
                ORDER BY threshold DESC
                LIMIT 1
            ),
            p_correct_delta,
            p_questions_delta,
            p_quizzes_delta,
            NOW()
        )
        ON CONFLICT (user_id) DO UPDATE SET
            total_xp = user_stats.total_xp + EXCLUDED.total_xp - user_stats.total_xp,
            level = GREATEST(user_stats.level, EXCLUDED.level),
            total_correct = user_stats.total_correct + EXCLUDED.total_correct - user_stats.total_correct,
            total_questions = user_stats.total_questions + EXCLUDED.total_questions - user_stats.total_questions,
            total_quizzes = user_stats.total_quizzes + EXCLUDED.total_quizzes - user_stats.total_quizzes,
            updated_at = NOW();
    END IF;

    RETURN;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to award XP: %', SQLERRM;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION award_user_xp TO authenticated;
GRANT EXECUTE ON FUNCTION award_user_xp TO anon;