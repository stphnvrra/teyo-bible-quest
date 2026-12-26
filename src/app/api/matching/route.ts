import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';
import { gameAction, gameError } from '@/lib/game/server';
export { POST } from './preload/route';

const answer = z.object({ sessionId: z.string().uuid(), leftId: z.string().uuid(), rightId: z.string().uuid(), timeSpentMs: z.number().int().min(0).max(3600000).optional() });
const complete = z.object({ sessionId: z.string().uuid(), complete: z.literal(true) });

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => null);
    const parsed = body?.complete ? complete.safeParse(body) : answer.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid match submission' } }, { status: 400 });
    const data = await gameAction(user.id, body.complete ? 'complete' : 'answer', { ...parsed.data, kind: 'matching' });
    return NextResponse.json({ success: true, data });
  } catch (error) { return gameError(error); }
}
