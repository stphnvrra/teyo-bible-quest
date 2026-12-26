import { connection, NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';

const historyQuerySchema = z.object({
  type: z.enum(['quiz', 'matching', 'all']).default('quiz'),
  limit: z.coerce.number().min(1).max(100).default(50),
  offset: z.coerce.number().min(0).default(0),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const query = historyQuerySchema.parse(Object.fromEntries(searchParams));

    const supabase = await createServerSupabaseClient();

    if (query.type === 'quiz' || query.type === 'all') {
      const { data: quizzes, error: quizzesError, count } = await supabase
        .from('quiz_sessions')
        .select(`
          id,
          mode,
          topic,
          difficulty,
          score,
          total_questions,
          correct_answers,
          xp_earned,
          started_at,
          completed_at
        `, { count: 'exact' })
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .range(query.offset, query.offset + query.limit - 1);

      if (quizzesError) {
        console.error('Quiz history fetch error:', quizzesError);
        return NextResponse.json(
          { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch quiz history' } },
          { status: 500 }
        );
      }

      if (query.type === 'quiz') {
        return NextResponse.json({
          success: true,
          data: quizzes || [],
          meta: {
            total: count || 0,
            limit: query.limit,
            offset: query.offset,
            hasMore: query.offset + query.limit < (count || 0),
          },
        });
      }

      // For 'all', also fetch matching
      const { data: matching, error: matchingError } = await supabase
        .from('matching_sessions')
        .select(`
          id,
          score,
          pairs_matched,
          total_pairs,
          time_seconds,
          xp_earned,
          started_at,
          completed_at
        `)
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .limit(query.limit);

      if (matchingError) {
        console.error('Matching history fetch error:', matchingError);
      }

      // Combine and sort by date
      const combined = [
        ...(quizzes || []).map(q => ({ ...q, type: 'quiz' })),
        ...(matching || []).map(m => ({ ...m, type: 'matching' })),
      ].sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
        .slice(0, query.limit);

      return NextResponse.json({
        success: true,
        data: combined,
        meta: {
          total: (count || 0) + (matching?.length || 0),
          limit: query.limit,
          offset: query.offset,
          hasMore: combined.length === query.limit,
        },
      });
    }

    // Matching only
    const { data: matching, error: matchingError, count } = await supabase
      .from('matching_sessions')
      .select(`
        id,
        score,
        pairs_matched,
        total_pairs,
        time_seconds,
        xp_earned,
        started_at,
        completed_at
      `, { count: 'exact' })
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .range(query.offset, query.offset + query.limit - 1);

    if (matchingError) {
      console.error('Matching history fetch error:', matchingError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch matching history' } },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: matching || [],
      meta: {
        total: count || 0,
        limit: query.limit,
        offset: query.offset,
        hasMore: query.offset + query.limit < (count || 0),
      },
    });
  } catch (error) {
    console.error('History fetch error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid query parameters', details: error.flatten().fieldErrors } },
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