import { connection, NextResponse } from 'next/server';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { gameError } from '@/lib/game/server';

export async function GET() {
  await connection();
  try {
    const user = await requireAuth();
    const { data, error } = await createAdminSupabaseClient().from('quest_progress')
      .select('mode,level,passed,best_score,attempts,completed_at').eq('user_id', user.id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data: data ?? [] }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return gameError(error); }
}
