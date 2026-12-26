import { connection, NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { gameError } from '@/lib/game/server';

const schema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  period: z.enum(['all_time', 'weekly', 'monthly']).default('all_time'),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    await requireAuth();
    const parsed = schema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) return NextResponse.json({ success: false, error: { message: 'Invalid ranking filters.' } }, { status: 400 });
    const { limit, offset, period } = parsed.data;
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc('get_quest_leaderboard', { p_limit: limit, p_offset: offset, p_period: period });
    if (error) throw new Error(error.message);
    const payload = data as { entries: unknown[]; total: number; myEntry: unknown } | null;
    if (!payload) throw new Error('UNAUTHORIZED');
    return NextResponse.json({ success: true, data: payload.entries, meta: {
      total: payload.total, limit, offset, hasMore: offset + limit < payload.total, myEntry: payload.myEntry,
    } }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return gameError(error); }
}
