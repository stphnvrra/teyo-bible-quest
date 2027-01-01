import { connection, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { gameRpc } from '@/lib/game/server';

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };

export async function GET() {
  await connection();
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (!user) {
      if (error && error.name !== 'AuthSessionMissingError' && ![400, 401, 403].includes(error.status ?? 0)) throw error;
      return NextResponse.json({ player: null }, { headers });
    }
    const [profile, overview, daily] = await Promise.all([
      supabase.from('profiles').select('display_name,username,avatar_url').eq('id', user.id).single(),
      gameRpc('quest_overview', { p_user_id: user.id }).catch(() => null),
      supabase.from('daily_challenge_completions').select('daily_challenges!inner(date)')
        .eq('user_id', user.id).eq('daily_challenges.date', new Date().toISOString().slice(0, 10)).limit(1),
    ]);
    return NextResponse.json({ player: {
      name: profile.data?.display_name || profile.data?.username || 'Player',
      avatarUrl: profile.data?.avatar_url ?? null,
      overview,
      dailyCompleted: daily.error ? null : Boolean(daily.data?.length),
    } }, { headers });
  } catch {
    return NextResponse.json({ error: 'Account status is temporarily unavailable.' }, { status: 503, headers });
  }
}
