import { connection, NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';
import { gameError, gameRpc, resumeAttempt } from '@/lib/game/server';
import { rejectInvalidGameMutation } from '@/lib/game/mutation-request';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  await connection();
  try {
    const user = await requireAuth();
    const data = await gameRpc('quest_overview', { p_user_id: user.id });
    return NextResponse.json({ success: true, data }, { headers });
  } catch (error) { return gameError(error); }
}

export async function POST(request: NextRequest) {
  const rejected = rejectInvalidGameMutation(request);
  if (rejected) return rejected;
  try {
    const user = await requireAuth();
    const parsed = z.object({ sessionId: z.string().uuid() }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid attempt.' } }, { status: 400 });
    return NextResponse.json({ success: true, data: await resumeAttempt(user.id, parsed.data.sessionId) }, { headers });
  } catch (error) { return gameError(error); }
}
