import { connection, NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';

const headers = { 'Cache-Control': 'private, no-store' };

async function respond(claim: boolean) {
  try {
    const user = await requireAuth();
    const admin = createAdminSupabaseClient();
    if (claim) {
      const { data: profile, error: profileError } = await admin.from('profiles').select('id').eq('id', user.id).maybeSingle();
      if (profileError) throw new Error(profileError.message);
      if (!profile) {
        // Older accounts may not have a profile yet. Never overwrite an existing one.
        const fallback = `player_${user.id.slice(0, 12)}`;
        const metadataName = typeof user.user_metadata?.username === 'string'
          ? user.user_metadata.username.toLowerCase() : '';
        const username = /^[a-z0-9_]{3,20}$/.test(metadataName) ? metadataName : fallback;
        const profileRow = { id: user.id, username, display_name: username, email: user.email || null };
        let inserted = await admin.from('profiles').upsert(profileRow, { onConflict: 'id', ignoreDuplicates: true });
        if (inserted.error?.code === '23505' && username !== fallback) {
          inserted = await admin.from('profiles').upsert({ ...profileRow, username: fallback }, { onConflict: 'id', ignoreDuplicates: true });
        }
        if (inserted.error) throw new Error(inserted.error.message);
      }
    }
    const { data, error } = claim
      ? await admin.rpc('claim_daily_login_reward', { p_user_id: user.id })
      : await admin.rpc('daily_login_reward_status', { p_user_id: user.id });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data }, { headers });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === 'UNAUTHORIZED';
    if (!unauthorized) console.error('Daily login reward failed:', error);
    return NextResponse.json({ success: false, error: unauthorized
      ? 'Please log in to collect rewards.' : 'Unable to load your login rewards. Please try again.' },
      { status: unauthorized ? 401 : 500, headers });
  }
}

export async function GET() {
  await connection();
  return respond(false);
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  let sameOrigin = true;
  try {
    if (origin) sameOrigin = new URL(origin).host === request.headers.get('host');
  } catch { sameOrigin = false; }
  if (!sameOrigin || request.headers.get('sec-fetch-site') === 'cross-site') {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403, headers });
  }
  return respond(true);
}
