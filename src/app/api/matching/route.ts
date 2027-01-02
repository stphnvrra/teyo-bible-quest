import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';
import { gameAction, gameError, gameRpc } from '@/lib/game/server';
import { rejectInvalidGameMutation } from '@/lib/game/mutation-request';
export { POST } from './preload/route';

const answer = z.object({ sessionId: z.string().uuid(), leftId: z.string().uuid(), rightId: z.string().uuid(), submissionId: z.string().uuid().optional(), timeSpentMs: z.number().int().min(0).max(3600000).optional() });
const complete = z.object({ sessionId: z.string().uuid(), complete: z.literal(true) });

export async function PATCH(request: NextRequest) {
  const rejected = rejectInvalidGameMutation(request);
  if (rejected) return rejected;
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => null);
    const parsed = body?.complete ? complete.safeParse(body) : answer.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid match submission' } }, { status: 400 });
    const data = await gameAction(user.id, body.complete ? 'complete' : 'answer', {
      ...parsed.data, ...(!body.complete && { submissionId: ('submissionId' in parsed.data ? parsed.data.submissionId : undefined) ?? randomUUID() }), kind: 'matching',
    }) as Record<string, unknown>;
    // Reveal only the explanation for a confirmed match in this player's round.
    if (!body.complete && data.matched === true) {
      try {
        const round = await gameRpc('quest_resume', { p_user_id: user.id, p_session_id: parsed.data.sessionId }) as {
          payload?: { leftId?: string; explanation?: string; reference?: string }[];
        };
        const pair = round.payload?.find(p => p.leftId === body.leftId);
        if (pair?.explanation) {
          data.explanation = pair.explanation;
          if (pair.reference) data.reference = pair.reference;
        }
      } catch {
        // The match and XP are already saved. Preserve the successful response.
        console.error('Unable to load saved matching explanation');
      }
    }
    return NextResponse.json({ success: true, data });
  } catch (error) { return gameError(error); }
}
