import { connection, NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';
import { mergedHistoryWindow } from '@/lib/game/history-window';

const historyQuerySchema = z.object({
  type: z.enum(['quiz', 'matching', 'all']).default('quiz'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).default(0),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const query = historyQuerySchema.parse(Object.fromEntries(searchParams));

    const supabase = await createServerSupabaseClient();

    if (query.type === 'all') {
      const window = await mergedHistoryWindow(
        (from, to, count) => supabase.from('quiz_sessions')
          .select('id,mode,topic,score,total_questions,correct_answers,xp_earned,started_at,completed_at', count ? { count: 'exact' } : {})
          .eq('user_id', user.id).order('started_at', { ascending: false, nullsFirst: false }).order('id', { ascending: true }).range(from, to),
        (from, to, count) => supabase.from('matching_sessions')
          .select('id,score,pairs_matched,total_pairs,time_seconds,xp_earned,started_at,completed_at', count ? { count: 'exact' } : {})
          .eq('user_id', user.id).order('started_at', { ascending: false, nullsFirst: false }).order('id', { ascending: true }).range(from, to),
        query.offset, query.limit,
      );
      return NextResponse.json({ success: true, data: window.data, meta: {
        total: window.total, limit: query.limit, offset: query.offset, hasMore: window.hasMore,
      } });
    }

    if (query.type === 'quiz') {
      const { data: quizzes, error: quizzesError, count } = await supabase
        .from('quiz_sessions')
        .select(`
          id,
          mode,
          topic,
          score,
          total_questions,
          correct_answers,
          xp_earned,
          started_at,
          completed_at
        `, { count: 'exact' })
        .eq('user_id', user.id)
        .order('started_at', { ascending: false, nullsFirst: false })
        .order('id', { ascending: true })
        .range(query.offset, query.offset + query.limit - 1);

      if (quizzesError) {
        console.error('Quiz history fetch error:', quizzesError);
        return NextResponse.json(
          { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch quiz history' } },
          { status: 500 }
        );
      }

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
      .order('started_at', { ascending: false, nullsFirst: false })
      .order('id', { ascending: true })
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
