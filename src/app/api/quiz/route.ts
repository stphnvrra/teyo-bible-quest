import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { gameAction, gameError } from '@/lib/game/server';
import { rejectInvalidGameMutation } from '@/lib/game/mutation-request';
export { POST } from './preload/route';

const answer = z.object({
  sessionId: z.string().uuid(), questionId: z.string().uuid(),
  selectedOptionId: z.string().min(1).max(100), timeSpentMs: z.number().int().min(0).max(3600000).optional(),
});
const complete = z.object({ sessionId: z.string().uuid(), complete: z.literal(true) });

export async function PATCH(request: NextRequest) {
  const rejected = rejectInvalidGameMutation(request);
  if (rejected) return rejected;
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => null);
    const parsed = body?.complete ? complete.safeParse(body) : answer.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid submission' } }, { status: 400 });
    const data = await gameAction(user.id, body.complete ? 'complete' : 'answer', { ...parsed.data, kind: 'quiz' });
    return NextResponse.json({ success: true, data });
  } catch (error) { return gameError(error); }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const id = z.string().uuid().safeParse(request.nextUrl.searchParams.get('sessionId'));
    if (!id.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid session ID' } }, { status: 400 });
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.from('quiz_sessions').select('*').eq('id', id.data).eq('user_id', user.id).single();
    if (error || !data) return NextResponse.json({ success: false, error: { code: 'SESSION_NOT_FOUND', message: 'Game not found' } }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) { return gameError(error); }
}
