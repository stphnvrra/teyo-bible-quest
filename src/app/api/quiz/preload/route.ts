import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { gameAction, gameError } from '@/lib/game/server';
import { levelDifficulty } from '@/lib/game/levels';

const schema = z.object({
  mode: z.enum(['quiz', 'daily_challenge', 'practice_mistakes']).default('quiz'),
  topic: z.string().max(100).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionCount: z.number().int().min(1).max(50).default(10),
  level: z.number().int().min(1).max(5).default(1),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const raw = await request.json().catch(() => {
      const params = Object.fromEntries(request.nextUrl.searchParams);
      return { ...params, ...(params.questionCount ? { questionCount: Number(params.questionCount) } : {}) };
    });
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid quiz configuration' } }, { status: 400 });
    const { mode } = parsed.data;
    const topic = mode === 'daily_challenge' ? undefined : parsed.data.topic;
    const level = parsed.data.level;
    const difficulty = mode === 'daily_challenge' || mode === 'practice_mistakes' ? undefined : levelDifficulty(level);
    const questionCount = mode === 'practice_mistakes' ? parsed.data.questionCount : 10;
    const admin = createAdminSupabaseClient();
    const day = new Date().toISOString().slice(0, 10);
    const { data, error } = await admin.rpc('select_quest_questions', {
      p_user_id: user.id, p_mode: mode, p_topic: topic ?? '', p_difficulty: difficulty ?? '',
      p_count: questionCount, p_day: day,
    });
    if (error) throw new Error(error.message);
    const selected = data ?? [];
    if (mode !== 'practice_mistakes' && selected.length < 10) return NextResponse.json({ success: false, error: { code: 'INSUFFICIENT_QUESTIONS', message: 'Not enough questions are available for this level yet.' } }, { status: 404 });
    if (!selected.length) return NextResponse.json({ success: false, error: { code: 'NO_QUESTIONS', message: 'No questions available for this selection.' } }, { status: 404 });
    const started = await gameAction(user.id, 'start', { kind: 'quiz', mode, level, topic, difficulty, payload: selected }) as { sessionId: string; payload?: typeof selected; level: number; totalXp: number };
    const actual = started.payload ?? selected;
    const clientQuestions = actual.map(q => ({
      id: q.id, type: q.type, question: q.question_text, options: q.options, fillBlankOptions: q.fill_blank_options
    }));
    return NextResponse.json({ success: true, data: { sessionId: started.sessionId, questions: clientQuestions, mode, level: started.level, totalXp: started.totalXp, topic, difficulty, totalQuestions: actual.length } });
  } catch (error) { return gameError(error); }
}
