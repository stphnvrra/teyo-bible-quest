import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { z } from 'zod';

const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  avatarUrl: string | null;
  totalXp: number;
  isCurrentUser: boolean;
}

export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const query = leaderboardQuerySchema.parse(Object.fromEntries(searchParams));

    const supabase = await createServerSupabaseClient();

    const { data, error } = await (supabase as unknown as {
      rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
    }).rpc('get_leaderboard_page', {
      p_limit: query.limit,
      p_offset: query.offset,
    });

    if (error) {
      console.error('Leaderboard RPC error:', error);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch leaderboard' } },
        { status: 500 }
      );
    }

    const payload = (data ?? {}) as {
      entries?: LeaderboardEntry[];
      total?: number;
      myEntry?: LeaderboardEntry | null;
      optedIn?: boolean;
      noticeSeen?: boolean;
    };

    const total = payload.total ?? 0;

    return NextResponse.json({
      success: true,
      data: payload.entries ?? [],
      meta: {
        total,
        limit: query.limit,
        offset: query.offset,
        hasMore: query.offset + query.limit < total,
        myEntry: payload.myEntry ?? null,
        optedIn: Boolean(payload.optedIn),
        noticeSeen: Boolean(payload.noticeSeen),
      },
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            details: error.flatten().fieldErrors,
          },
        },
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
