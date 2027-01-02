import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { findAttempt, resumeAttempt, startAttempt, gameError, gameRpc } from '@/lib/game/server';
import { orderedFixedContent } from '@/lib/game/fixed-content';
import { resolveQuestLevel } from '@/lib/game/current-level';
import { rejectInvalidGameMutation } from '@/lib/game/mutation-request';

const schema = z.object({
  mode: z.enum(['quiz', 'daily_challenge', 'practice_mistakes']).default('quiz'),
  topic: z.string().max(100).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionCount: z.number().int().min(1).max(50).default(10),
  level: z.number().int().min(1).max(2147483647).optional(),
}).refine(data => data.mode === 'practice_mistakes' || data.questionCount === 10, {
  path: ['questionCount'], message: 'Trivia and daily challenges contain 10 questions.',
});

export async function POST(request: NextRequest) {
  const rejected = rejectInvalidGameMutation(request);
  if (rejected) return rejected;
  try {
    const user = await requireAuth();
    const raw = await request.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid quiz configuration' } }, { status: 400 });
    const { mode } = parsed.data;
    const level = await resolveQuestLevel(user.id, mode, parsed.data.level);
    if (mode !== 'quiz' && level > 5) return gameError(new Error('INVALID_LEVEL'));
    const existing = await findAttempt(user.id, mode, level);
    if (existing) return NextResponse.json({ success: true, data: await resumeAttempt(user.id, existing) });

    if (mode === 'quiz') {
      const rows = await gameRpc('select_fixed_quest_items', { p_mode: mode, p_level: level });
      const payload = orderedFixedContent(rows, 10);
      if (!payload) return NextResponse.json({ success: false, error: { code: 'LEVEL_UNAVAILABLE', message: 'This level has not been published.' } }, { status: 404 });
      return NextResponse.json({ success: true, data: await startAttempt(user.id, { kind: 'quiz', mode, level, payload }) });
    }

    // Daily and practice retain their existing selection rules and saved attempts.
    const topic = mode === 'daily_challenge' ? undefined : parsed.data.topic;
    const questionCount = mode === 'practice_mistakes' ? parsed.data.questionCount : 10;
    const admin = createAdminSupabaseClient();
    const day = new Date().toISOString().slice(0, 10);
    const { data, error } = await admin.rpc('select_quest_questions', {
      p_user_id: user.id, p_mode: mode, p_topic: topic ?? '', p_difficulty: '',
      p_count: questionCount, p_day: day,
    });
    if (error) throw new Error(error.message);
    const selected = data ?? [];
    if (mode === 'daily_challenge' && selected.length < 10) return NextResponse.json({ success: false, error: { code: 'INSUFFICIENT_QUESTIONS', message: 'Not enough questions are available for this challenge yet.' } }, { status: 404 });
    if (!selected.length) return NextResponse.json({ success: false, error: { code: 'NO_QUESTIONS', message: 'No questions available for this selection.' } }, { status: 404 });
    const started = await startAttempt(user.id, { kind: 'quiz', mode, level, topic, payload: selected });
    return NextResponse.json({ success: true, data: started });
  } catch (error) { return gameError(error); }
}
