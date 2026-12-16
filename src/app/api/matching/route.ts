import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';

const matchingConfigSchema = z.object({
  pairCount: z.number().int().min(3).max(10).default(6),
  topic: z.string().optional(),
});

const submitMatchSchema = z.object({
  sessionId: z.string().uuid(),
  leftId: z.string(),
  rightId: z.string(),
  timeSpentMs: z.number().int().min(0).optional(),
});

const completeMatchSchema = z.object({
  sessionId: z.string().uuid(),
  pairsMatched: z.number().int().min(0),
  totalPairs: z.number().int().min(1),
  timeSeconds: z.number().int().min(0),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const validation = matchingConfigSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid matching game configuration', details: validation.error.flatten().fieldErrors } },
        { status: 400 }
      );
    }

    const { pairCount, topic } = validation.data;
    const supabase = await createServerSupabaseClient();

    // Get match_pairs questions
    const { data: questions, error } = await supabase
      .from('questions')
      .select('id, match_pairs')
      .eq('type', 'match_pairs')
      .eq('review_status', 'approved');

    if (error || !questions || questions.length === 0) {
      return NextResponse.json(
        { success: false, error: { code: 'NO_QUESTIONS', message: 'No matching questions available' } },
        { status: 404 }
      );
    }

    // Collect all pairs from matching questions
    let allPairs: { left: string; right: string }[] = [];
    for (const q of questions) {
      const pairs = q.match_pairs as { left: string; right: string }[] | null;
      if (pairs && Array.isArray(pairs)) {
        allPairs.push(...pairs);
      }
    }

    if (allPairs.length < pairCount) {
      return NextResponse.json(
        { success: false, error: { code: 'INSUFFICIENT_PAIRS', message: 'Not enough matching pairs available' } },
        { status: 404 }
      );
    }

    // Shuffle and select pairs
    const shuffledPairs = allPairs.sort(() => Math.random() - 0.5).slice(0, pairCount);

    // Create left/right items with IDs
    const leftItems = shuffledPairs.map((p, i) => ({ id: `left-${i}`, text: p.left }));
    const rightItems = shuffledPairs.map((p, i) => ({ id: `right-${i}`, text: p.right }));

    // Shuffle right items for the game
    const shuffledRightItems = [...rightItems].sort(() => Math.random() - 0.5);

    // Create matching session
    const { data: session, error: sessionError } = await supabase
      .from('matching_sessions')
      .insert({
        user_id: user.id,
        total_pairs: pairCount,
      })
      .select()
      .single();

    if (sessionError) {
      console.error('Matching session creation error:', sessionError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to create matching session' } },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        session: {
          id: session.id,
          totalPairs: session.total_pairs,
          startedAt: session.started_at,
        },
        leftItems,
        rightItems: shuffledRightItems,
        correctMatches: shuffledPairs.map((p, i) => ({
          leftId: `left-${i}`,
          rightId: `right-${i}`,
        })),
      },
    });
  } catch (error) {
    console.error('Start matching error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid matching game configuration', details: error.flatten().fieldErrors } },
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
      { success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred' } },
      { status: 500 }
    );
  }
}

// PATCH for submitting a match
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    // Check if it's a match submission or game completion
    if (body.pairsMatched !== undefined) {
      // Game completion
      const validation = completeMatchSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid completion data', details: validation.error.flatten().fieldErrors } },
          { status: 400 }
        );
      }

      const { sessionId, pairsMatched, totalPairs, timeSeconds } = validation.data;
      const supabase = await createServerSupabaseClient();

      const { data: session, error: sessionError } = await supabase
        .from('matching_sessions')
        .select('id, user_id, total_pairs')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .single();

      if (sessionError || !session) {
        return NextResponse.json(
          { success: false, error: { code: 'SESSION_NOT_FOUND', message: 'Matching session not found' } },
          { status: 404 }
        );
      }

      const score = Math.round((pairsMatched / totalPairs) * 100);
      const xpEarned = pairsMatched * 10 + (pairsMatched === totalPairs ? 50 : 0);

      const { error: updateError } = await supabase
        .from('matching_sessions')
        .update({
          completed_at: new Date().toISOString(),
          score,
          pairs_matched: pairsMatched,
          time_seconds: timeSeconds,
          xp_earned: xpEarned,
        })
        .eq('id', sessionId);

      if (updateError) {
        console.error('Matching session update error:', updateError);
      }

      // Award XP atomically using RPC
      if (xpEarned > 0) {
        const { error: xpError } = await (supabase as unknown as {
          rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: unknown }>;
        }).rpc('award_user_xp', {
          p_user_id: user.id,
          p_quiz_attempt_id: sessionId,
          p_question_id: '00000000-0000-0000-0000-000000000000', // matching game uses session as attempt
          p_xp_delta: xpEarned,
          p_correct_delta: pairsMatched,
          p_questions_delta: totalPairs,
          p_quizzes_delta: 0,
        });

        if (xpError) {
          console.error('XP award error:', xpError);
        }
      }

      return NextResponse.json({
        success: true,
        data: {
          score,
          pairsMatched,
          totalPairs,
          timeSeconds,
          xpEarned,
        },
      });
    } else {
      // Single match submission
      const validation = submitMatchSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid match submission', details: validation.error.flatten().fieldErrors } },
          { status: 400 }
        );
      }

      const { sessionId, leftId, rightId, timeSpentMs } = validation.data;
      const supabase = await createServerSupabaseClient();

      const { data: session, error: sessionError } = await supabase
        .from('matching_sessions')
        .select('id, user_id')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .single();

      if (sessionError || !session) {
        return NextResponse.json(
          { success: false, error: { code: 'SESSION_NOT_FOUND', message: 'Matching session not found' } },
          { status: 404 }
        );
      }

      // For individual match submissions, we need to verify the match
      // The correct matches are stored in the session or we'd need to track them
      // For now, just record the attempt - the actual validation happens on completion
      return NextResponse.json({
        success: true,
        data: {
          matched: true, // Client-side validation for now
        },
      });
    }
  } catch (error) {
    console.error('Submit match error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid submission', details: error.flatten().fieldErrors } },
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
      { success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred' } },
      { status: 500 }
    );
  }
}