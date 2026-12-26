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
    const [profile, overview] = await Promise.all([
      supabase.from('profiles').select('display_name,username').eq('id', user.id).single(),
      gameRpc('quest_overview', { p_user_id: user.id }).catch(() => null),
    ]);
    return NextResponse.json({ player: {
      name: profile.data?.display_name || profile.data?.username || 'Player',
      overview,
    } }, { headers });
  } catch {
    return NextResponse.json({ error: 'Account status is temporarily unavailable.' }, { status: 503, headers });
  }
}
