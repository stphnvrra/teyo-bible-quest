import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { createServerSupabaseClient, createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { calculateLevel, XP_VALUES } from '@/lib/utils';

// Quiz config schema
const quizConfigSchema = z.object({
  mode: z.enum(['quiz', 'matching', 'daily_challenge', 'practice_mistakes']).default('quiz'),
  topic: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionCount: z.number().int().min(1).max(50).default(10),
  questionIds: z.array(z.string().uuid()).optional(),
});

// Answer submission schema
const submitAnswerSchema = z.object({
  sessionId: z.string().uuid(),
  questionId: z.string().uuid(),
  selectedOptionId: z.string().optional(),
  timeSpentMs: z.number().int().min(0).optional(),
});

// Level thresholds
const LEVEL_THRESHOLDS = {
  1: 0, 2: 100, 3: 250, 4: 500, 5: 1000,
  6: 2000, 7: 3500, 8: 5500, 9: 8000, 10: 11000,
};

function calculateXpEarned(correct: number, total: number, streak: number): number {
  let xp = correct * XP_VALUES.correctAnswer;
  xp += total * XP_VALUES.participation;
  if (streak > 0) {
    xp += streak * XP_VALUES.streakBonus;
  }
  if (correct === total && total > 0) {
    xp += XP_VALUES.perfectRound;
  }
  return xp;
}

function calculateNewLevel(currentXp: number, xpEarned: number): number {
  const newXp = currentXp + xpEarned;
  return calculateLevel(newXp, LEVEL_THRESHOLDS);
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json().catch(() => ({}));
    const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
    const validation = quizConfigSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid quiz configuration',
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const { mode, topic, difficulty, questionCount, questionIds } = validation.data;
    const supabase = await createServerSupabaseClient();
    const adminSupabase = createAdminSupabaseClient();

    const getCachedQuestions = unstable_cache(
      async () => {
        let query = adminSupabase
          .from('questions')
          .select('id, type, question_text, options, correct_option_id, match_pairs, fill_blank_options, correct_fill_blank_index')
          .eq('review_status', 'approved');

        if (topic) query = query.eq('topic', topic);
        if (difficulty) query = query.eq('difficulty', difficulty);
        if (mode === 'quiz' || mode === 'daily_challenge' || mode === 'practice_mistakes') {
          query = query.in('type', ['multiple_choice', 'true_false', 'fill_blank']);
        } else if (mode === 'matching') {
          query = query.eq('type', 'match_pairs');
        }

        if (questionIds && questionIds.length > 0) {
          query = query.in('id', questionIds);
        } else {
          query = query.limit(questionCount * 3);
        }

        return query;
      },
      ['quiz-questions', mode, topic ?? '', difficulty ?? '', String(questionCount), (questionIds ?? []).join(',')],
      { revalidate: 300, tags: ['questions'] }
    );

    const { data: questions, error: questionsError } = await getCachedQuestions();

    if (questionsError) {
      console.error('Quiz questions fetch error:', questionsError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch questions' } },
        { status: 500 }
      );
    }

    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { success: false, error: { code: 'NO_QUESTIONS', message: 'No questions available for this configuration' } },
        { status: 404 }
      );
    }

    // Shuffle and limit
    const shuffledQuestions = questions
      .sort(() => Math.random() - 0.5)
      .slice(0, questionCount);

    // Transform for client (hide correct answers)
    const clientQuestions = shuffledQuestions.map(q => ({
      id: q.id,
      type: q.type,
      question: q.question_text,
      options: q.options,
      matchPairs: q.match_pairs,
      fillBlankOptions: q.fill_blank_options,
      // Don't send correct answers!
    }));

    // Create quiz session
    const { data: session, error: sessionError } = await adminSupabase
      .from('quiz_sessions')
      .insert({
        user_id: user.id,
        mode,
        topic,
        difficulty,
        total_questions: shuffledQuestions.length,
      })
      .select()
      .single();

    if (sessionError) {
      console.error('Quiz session creation error:', sessionError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to create quiz session' } },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        session: {
          id: session.id,
          mode: session.mode,
          topic: session.topic,
          difficulty: session.difficulty,
          totalQuestions: session.total_questions,
          startedAt: session.started_at,
        },
        questions: clientQuestions,
      },
    });
  } catch (error) {
    console.error('Start quiz error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid quiz configuration', details: error.flatten().fieldErrors } },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}

// PATCH for submitting answers or completing a session
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json().catch(() => ({}));
    const body = rawBody && typeof rawBody === 'object' ? rawBody : {};

    // Handle session completion
    if (body.complete === true) {
      const { sessionId } = body;
      if (!sessionId) {
        return NextResponse.json(
          { success: false, error: { code: 'VALIDATION_ERROR', message: 'Session ID required' } },
          { status: 400 }
        );
      }

      const supabase = await createServerSupabaseClient();

      const { data: session, error: sessionError } = await supabase
        .from('quiz_sessions')
        .select('id, user_id, mode, total_questions, correct_answers, score, xp_earned')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .single();

      if (sessionError || !session) {
        return NextResponse.json(
          { success: false, error: { code: 'SESSION_NOT_FOUND', message: 'Quiz session not found' } },
          { status: 404 }
        );
      }

      const xpEarned = session.correct_answers * XP_VALUES.correctAnswer + session.total_questions * XP_VALUES.participation;

      const { error: xpError } = await (supabase as unknown as {
        rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: unknown }>;
      }).rpc('award_user_xp', {
        p_user_id: user.id,
        p_quiz_attempt_id: sessionId,
        p_question_id: sessionId,
        p_xp_delta: xpEarned,
        p_correct_delta: session.correct_answers,
        p_questions_delta: session.total_questions,
        p_quizzes_delta: 1,
      });

      if (xpError) {
        console.error('Session XP award error:', xpError);
      }

      const { error: updateError } = await supabase
        .from('quiz_sessions')
        .update({
          completed_at: new Date().toISOString(),
          xp_earned: xpEarned,
        })
        .eq('id', sessionId);

      if (updateError) {
        return NextResponse.json(
          { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to complete session' } },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        data: {
          sessionId,
          totalQuestions: session.total_questions,
          correctAnswers: session.correct_answers,
          xpEarned,
          completed: true,
        },
      });
    }

    const validation = submitAnswerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid answer submission', details: validation.error.flatten().fieldErrors } },
        { status: 400 }
      );
    }

    const { sessionId, questionId, selectedOptionId, timeSpentMs } = validation.data;
    const supabase = await createServerSupabaseClient();

    // Verify session belongs to user
    const { data: session, error: sessionError } = await supabase
      .from('quiz_sessions')
      .select('id, user_id, mode, total_questions, correct_answers, score')
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .single();

    if (sessionError || !session) {
      return NextResponse.json(
        { success: false, error: { code: 'SESSION_NOT_FOUND', message: 'Quiz session not found' } },
        { status: 404 }
      );
    }

    // Get the question
    const { data: question, error: questionError } = await supabase
      .from('questions')
      .select('type, correct_option_id, explanation, scripture_reference, match_pairs, fill_blank_options, correct_fill_blank_index')
      .eq('id', questionId)
      .single();

    if (questionError || !question) {
      return NextResponse.json(
        { success: false, error: { code: 'QUESTION_NOT_FOUND', message: 'Question not found' } },
        { status: 404 }
      );
    }

    // Determine if answer is correct
    let isCorrect = false;
    let correctAnswerText = '';

    if (question.type === 'multiple_choice' || question.type === 'true_false') {
      isCorrect = selectedOptionId === question.correct_option_id;
      // Find the correct option text
      // Note: We'd need to fetch options for this, but for now just return the ID
    } else if (question.type === 'fill_blank') {
      isCorrect = selectedOptionId !== undefined && parseInt(selectedOptionId) === question.correct_fill_blank_index;
    }

    // Rate-limit: max 30 answers per minute per user
    const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
    const { count: recentAnswersCount } = await supabase
      .from('user_answers')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('answered_at', oneMinuteAgo);

    if ((recentAnswersCount ?? 0) >= 30) {
      return NextResponse.json(
        { success: false, error: { code: 'RATE_LIMITED', message: 'Too many submissions. Please slow down.' } },
        { status: 429 }
      );
    }

    // Record answer (unique constraint prevents duplicate XP for same question in session)
    const { error: answerError } = await supabase
      .from('user_answers')
      .insert({
        user_id: user.id,
        session_id: sessionId,
        question_id: questionId,
        selected_option_id: selectedOptionId,
        is_correct: isCorrect,
        time_spent_ms: timeSpentMs,
      });

    if (answerError) {
      if (answerError.code === '23505') {
        return NextResponse.json(
          { success: false, error: { code: 'DUPLICATE_ANSWER', message: 'Answer already submitted for this question' } },
          { status: 409 }
        );
      }
      console.error('Answer insert error:', answerError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to record answer' } },
        { status: 500 }
      );
    }

    const xpEarned = isCorrect ? XP_VALUES.correctAnswer : XP_VALUES.participation;

    // Atomically award XP on the server
    const { error: xpError } = await (supabase as unknown as {
      rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: unknown }>;
    }).rpc('award_user_xp', {
      p_user_id: user.id,
      p_xp_delta: xpEarned,
      p_correct_delta: isCorrect ? 1 : 0,
      p_questions_delta: 1,
      p_quizzes_delta: 0,
    });

    if (xpError) {
      // Fallback: update user_stats directly via admin client if RPC is not yet installed
      const adminSupabase = createAdminSupabaseClient();
      const { data: currentStats } = await adminSupabase
        .from('user_stats')
        .select('total_xp, total_correct, total_questions')
        .eq('user_id', user.id)
        .single();

      const newTotalXp = (currentStats?.total_xp ?? 0) + xpEarned;
      const newLevel = calculateLevel(newTotalXp, LEVEL_THRESHOLDS);

      await adminSupabase
        .from('user_stats')
        .upsert(
          {
            user_id: user.id,
            total_xp: newTotalXp,
            level: newLevel,
            total_correct: (currentStats?.total_correct ?? 0) + (isCorrect ? 1 : 0),
            total_questions: (currentStats?.total_questions ?? 0) + 1,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
    }

    // Update session
    const newCorrectAnswers = session.correct_answers + (isCorrect ? 1 : 0);
    const newScore = session.score + (isCorrect ? 10 : 0);

    const { error: updateError } = await supabase
      .from('quiz_sessions')
      .update({
        correct_answers: newCorrectAnswers,
        score: newScore,
      })
      .eq('id', sessionId);

    if (updateError) {
      console.error('Session update error:', updateError);
    }

    return NextResponse.json({
      success: true,
      data: {
        isCorrect,
        correctAnswer: question.correct_option_id,
        explanation: question.explanation,
        scriptureReference: question.scripture_reference,
        xpEarned,
      },
    });
  } catch (error) {
    console.error('Submit answer error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid answer submission', details: error.flatten().fieldErrors } },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}

// GET for quiz session details
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Session ID required' } },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    const { data: session, error } = await supabase
      .from('quiz_sessions')
      .select('*, user_answers(*, questions(*))')
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .single();

    if (error || !session) {
      return NextResponse.json(
        { success: false, error: { code: 'SESSION_NOT_FOUND', message: 'Quiz session not found' } },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: session });
  } catch (error) {
    console.error('Get session error:', error);
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}