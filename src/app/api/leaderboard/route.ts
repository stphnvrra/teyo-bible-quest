import { connection, NextRequest, NextResponse } from 'next/server';
import {
  createServerSupabaseClient,
  createAdminSupabaseClient,
  requireAuth,
} from '@/lib/supabase/server';
import { z } from 'zod';

const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  period: z.enum(['all_time', 'weekly', 'monthly']).default('all_time'),
});

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  avatarUrl: string | null;
  totalXp: number;
  isCurrentUser: boolean;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await requireAuth();

    const { searchParams } = new URL(request.url);
    const query = leaderboardQuerySchema.parse(Object.fromEntries(searchParams));

    const supabase = await createServerSupabaseClient();

    // Primary path for all_time: use get_leaderboard_page RPC if migration 004 is applied
    if (query.period === 'all_time') {
      const { data, error } = await (supabase as unknown as {
        rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
      }).rpc('get_leaderboard_page', {
        p_limit: query.limit,
        p_offset: query.offset,
      });

      if (!error && data) {
        const payload = data as {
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
      }
    }

    const adminSupabase = createAdminSupabaseClient();

    // Weekly / Monthly period aggregation from quiz_sessions
    if (query.period === 'weekly' || query.period === 'monthly') {
      const days = query.period === 'weekly' ? 7 : 30;
      const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

      const { data: sessions, error: sessionsError } = await adminSupabase
        .from('quiz_sessions')
        .select('user_id, xp_earned, profiles!inner(username, display_name, avatar_url)')
        .gte('started_at', cutoff);

      if (sessionsError) {
        console.error('Leaderboard period error:', sessionsError);
        return NextResponse.json(
          { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch leaderboard' } },
          { status: 500 }
        );
      }

      const byUser = new Map<
        string,
        { displayName: string; avatarUrl: string | null; totalXp: number }
      >();

      for (const s of sessions ?? []) {
        const profile = s.profiles as unknown as {
          username: string;
          display_name: string | null;
          avatar_url: string | null;
        };
        const existing = byUser.get(s.user_id);
        const xp = s.xp_earned ?? 0;
        if (existing) {
          existing.totalXp += xp;
        } else {
          byUser.set(s.user_id, {
            displayName: profile.display_name?.trim() || profile.username,
            avatarUrl: profile.avatar_url,
            totalXp: xp,
          });
        }
      }

      const sorted = Array.from(byUser.entries()).sort((a, b) => b[1].totalXp - a[1].totalXp);
      const allRanked: LeaderboardEntry[] = [];
      let currentRank = 0;
      let prevXp: number | null = null;
      let myEntry: LeaderboardEntry | null = null;

      sorted.forEach(([uid, info], index) => {
        if (prevXp === null || info.totalXp !== prevXp) {
          currentRank = index + 1;
          prevXp = info.totalXp;
        }
        const entry: LeaderboardEntry = {
          rank: currentRank,
          displayName: info.displayName,
          avatarUrl: info.avatarUrl,
          totalXp: info.totalXp,
          isCurrentUser: uid === user.id,
        };
        if (entry.isCurrentUser) myEntry = entry;
        allRanked.push(entry);
      });

      const total = allRanked.length;
      return NextResponse.json({
        success: true,
        data: allRanked.slice(query.offset, query.offset + query.limit),
        meta: {
          total,
          limit: query.limit,
          offset: query.offset,
          hasMore: query.offset + query.limit < total,
          myEntry,
          optedIn: true,
          noticeSeen: true,
        },
      });
    }

    // Fallback path for all_time: query via admin client without exposing user_id or private fields
    const { data: rows, error: fallbackError } = await adminSupabase
      .from('user_stats')
      .select('user_id, total_xp, profiles!inner(username, display_name, avatar_url)')
      .order('total_xp', { ascending: false });

    if (fallbackError) {
      console.error('Leaderboard fallback error:', fallbackError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch leaderboard' } },
        { status: 500 }
      );
    }

    const allRanked: LeaderboardEntry[] = [];
    let currentRank = 0;
    let prevXp: number | null = null;
    let myEntry: LeaderboardEntry | null = null;

    (rows ?? []).forEach((row, index) => {
      const xp = row.total_xp ?? 0;
      if (prevXp === null || xp !== prevXp) {
        currentRank = index + 1;
        prevXp = xp;
      }
      const profile = row.profiles as unknown as {
        username: string;
        display_name: string | null;
        avatar_url: string | null;
      };
      const entry: LeaderboardEntry = {
        rank: currentRank,
        displayName: profile.display_name?.trim() || profile.username,
        avatarUrl: profile.avatar_url,
        totalXp: xp,
        isCurrentUser: row.user_id === user.id,
      };
      if (entry.isCurrentUser) {
        myEntry = entry;
      }
      allRanked.push(entry);
    });

    const total = allRanked.length;
    const paged = allRanked.slice(query.offset, query.offset + query.limit);

    return NextResponse.json(
      {
        success: true,
        data: paged,
        meta: {
          total,
          limit: query.limit,
          offset: query.offset,
          hasMore: query.offset + query.limit < total,
          myEntry,
          optedIn: true,
          noticeSeen: true,
        },
      },
      {
        headers: {
          'Cache-Control': 'private, max-age=15, stale-while-revalidate=30',
        },
      }
    );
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
