import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient, requireAuth } from '@/lib/supabase/server';

const matchingPreloadSchema = z.object({
  pairCount: z.number().int().min(3).max(10).default(6),
  topic: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const validation = matchingPreloadSchema.safeParse(body);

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
        sessionId: session.id,
        leftItems,
        rightItems: shuffledRightItems,
        correctMatches: shuffledPairs.map((p, i) => ({
          leftId: `left-${i}`,
          rightId: `right-${i}`,
        })),
      },
    });
  } catch (error) {
    console.error('Preload matching error:', error);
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
      { success: false, error: { code: 'SERVER_ERROR', message: error instanceof Error ? error.message : 'An unexpected error occurred' } },
      { status: 500 }
    );
  }
}