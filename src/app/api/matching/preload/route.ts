import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';
import { findAttempt, resumeAttempt, startAttempt, gameError, gameRpc } from '@/lib/game/server';
import { orderedFixedContent } from '@/lib/game/fixed-content';
import { resolveQuestLevel } from '@/lib/game/current-level';
import { rejectInvalidGameMutation } from '@/lib/game/mutation-request';

const schema = z.object({
  pairCount: z.literal(6).default(6),
  topic: z.string().max(100).optional(),
  level: z.number().int().min(1).max(2147483647).optional(),
});

export async function POST(request: NextRequest) {
  const rejected = rejectInvalidGameMutation(request);
  if (rejected) return rejected;
  try {
    const user = await requireAuth();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid matching configuration' } }, { status: 400 });
    const level = await resolveQuestLevel(user.id, 'matching', parsed.data.level);
    const existing = await findAttempt(user.id, 'matching', level);
    if (existing) return NextResponse.json({ success: true, data: await resumeAttempt(user.id, existing) });
    const rows = await gameRpc('select_fixed_quest_items', { p_mode: 'matching', p_level: level });
    const payload = orderedFixedContent(rows, 6);
    if (!payload) return NextResponse.json({ success: false, error: { code: 'LEVEL_UNAVAILABLE', message: 'This level has not been published.' } }, { status: 404 });
    // quest_start assigns opaque pair IDs and verifies the published snapshot in the database.
    const data = await startAttempt(user.id, { kind: 'matching', mode: 'matching', level, payload });
    return NextResponse.json({ success: true, data });
  } catch (error) { return gameError(error); }
}
