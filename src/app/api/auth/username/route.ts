import { NextRequest, NextResponse } from 'next/server';
import { allowAuthAttempt } from '@/lib/supabase/auth-limit';
import { createAdminSupabaseClient } from '@/lib/supabase/server';
import { isValidUsername } from '@/lib/utils';

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  try {
    if (!await allowAuthAttempt(request, 'username')) {
      return reply({ error: 'Too many checks. Please try again later.' }, 429);
    }
    const body = await request.json().catch(() => null);
    if (typeof body?.username !== 'string' || !isValidUsername(body.username)) {
      return reply({ error: 'Use 3–20 letters, numbers, or underscores.' }, 400);
    }
    const admin = createAdminSupabaseClient();
    const { data, error } = await admin.from('profiles')
      .select('id').eq('username', body.username.toLowerCase()).maybeSingle();
    if (error) throw error;
    return reply({ available: !data });
  } catch {
    return reply({ error: 'Unable to check username right now. Please try again.' }, 500);
  }
}
