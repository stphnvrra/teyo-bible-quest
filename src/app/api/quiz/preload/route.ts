import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { gameAction, gameError, shuffle } from '@/lib/game/server';
import { createHash } from 'node:crypto';
import { unstable_cache } from 'next/cache';

const schema = z.object({
  mode: z.enum(['quiz', 'daily_challenge', 'practice_mistakes']).default('quiz'),
  topic: z.string().max(100).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionCount: z.number().int().min(1).max(50).default(10),
});

// Cache only the server-side approved question bank. Player history is never cached here.
const getQuestionBank = unstable_cache(async (topic: string, difficulty: string, page: number) => {
  const admin = createAdminSupabaseClient();
  let query = admin.from('questions')
    .select('id,type,question_text,options,correct_option_id,fill_blank_options,correct_fill_blank_index,explanation,scripture_reference,translation,tags')
    .eq('review_status', 'approved').in('type', ['multiple_choice', 'true_false', 'fill_blank']);
  if (topic) query = query.eq('topic', topic);
  if (difficulty) query = query.eq('difficulty', difficulty);
  const { data, error } = await query.order('id').range(page * 500, page * 500 + 499);
  if (error) throw new Error(error.message);
  return data ?? [];
}, ['approved-quiz-bank-v2'], { revalidate: 300, tags: ['questions'] });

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
    const difficulty = mode === 'daily_challenge' ? undefined : parsed.data.difficulty;
    const questionCount = mode === 'daily_challenge' ? 10 : parsed.data.questionCount;
    const admin = createAdminSupabaseClient();
    const questions: Awaited<ReturnType<typeof getQuestionBank>> = [];
    // Paginate to respect the Data API row limit and include the whole bank.
    for (let page = 0; page < 20; page++) {
      const batch = await getQuestionBank(topic ?? '', difficulty ?? '', page);
      questions.push(...batch);
      if (batch.length < 500) break;
    }
    let eligibleQuestions = questions;
    if (mode === 'practice_mistakes') {
      const { data: mistakes, error } = await admin.from('user_answers').select('question_id')
        .eq('user_id', user.id).eq('is_correct', false).order('answered_at', { ascending: false }).limit(500);
      if (error) throw new Error(error.message);
      const ids = new Set((mistakes ?? []).map(a => a.question_id));
      eligibleQuestions = questions.filter(q => ids.has(q.id));
    }
    const available = eligibleQuestions.filter(q => q.type === 'fill_blank'
      ? Array.isArray(q.fill_blank_options) && q.correct_fill_blank_index !== null
      : Array.isArray(q.options) && q.correct_option_id !== null);
    const day = new Date().toISOString().slice(0, 10);
    // Daily questions are stable for the UTC day across players.
    const ordered = mode === 'daily_challenge'
      ? available.sort((a, b) => createHash('sha256').update(day + a.id).digest('hex').localeCompare(createHash('sha256').update(day + b.id).digest('hex')))
      : shuffle(available);
    const selected = ordered.slice(0, questionCount);
    if (!selected.length) return NextResponse.json({ success: false, error: { code: 'NO_QUESTIONS', message: 'No questions available for this selection.' } }, { status: 404 });
    const started = await gameAction(user.id, 'start', { kind: 'quiz', mode, topic, difficulty, payload: selected }) as { sessionId: string; payload?: typeof selected };
    const actual = started.payload ?? selected;
    const clientQuestions = actual.map(q => ({
      id: q.id, type: q.type, question: q.question_text, options: q.options, fillBlankOptions: q.fill_blank_options
    }));
    return NextResponse.json({ success: true, data: { sessionId: started.sessionId, questions: clientQuestions, mode, topic, difficulty, totalQuestions: actual.length } });
  } catch (error) { return gameError(error); }
}
