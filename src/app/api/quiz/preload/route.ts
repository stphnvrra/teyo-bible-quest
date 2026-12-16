import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient, createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { unstable_cache } from 'next/cache';

const quizPreloadSchema = z.object({
  mode: z.enum(['quiz', 'daily_challenge', 'practice_mistakes']).default('quiz'),
  topic: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionCount: z.number().int().min(1).max(50).default(10),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json().catch(() => ({}));
    const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
    const validation = quizPreloadSchema.safeParse(body);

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

    const { mode, topic, difficulty, questionCount } = validation.data;
    const adminSupabase = createAdminSupabaseClient();

    // Use cached query for questions
    const getCachedQuestions = unstable_cache(
      async () => {
        let query = adminSupabase
          .from('questions')
          .select(`
            id,
            type,
            question_text,
            options,
            correct_option_id,
            match_pairs,
            fill_blank_options,
            correct_fill_blank_index,
            explanation,
            scripture_reference,
            translation,
            tags
          `)
          .eq('review_status', 'approved');

        if (topic) query = query.eq('topic', topic);
        if (difficulty) query = query.eq('difficulty', difficulty);
        query = query.in('type', ['multiple_choice', 'true_false', 'fill_blank']);
        query = query.limit(questionCount * 3);

        return query;
      },
      ['quiz-questions-preload', mode, topic ?? '', difficulty ?? '', String(questionCount)],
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

    // Transform for client - INCLUDE correct answers for instant local validation
    const clientQuestions = shuffledQuestions.map(q => ({
      id: q.id,
      type: q.type,
      question: q.question_text,
      options: q.options,
      correctOptionId: q.correct_option_id,
      matchPairs: q.match_pairs,
      fillBlankOptions: q.fill_blank_options,
      correctFillBlankIndex: q.correct_fill_blank_index,
      explanation: q.explanation,
      scriptureReference: q.scripture_reference,
      translation: q.translation,
      tags: q.tags || [],
    }));

    // Create quiz session
    const supabase = await createServerSupabaseClient();
    const { data: session, error: sessionError } = await supabase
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
        sessionId: session.id,
        questions: clientQuestions,
        mode,
        topic,
        difficulty,
        totalQuestions: shuffledQuestions.length,
      },
    });
  } catch (error) {
    console.error('Preload quiz error:', error);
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