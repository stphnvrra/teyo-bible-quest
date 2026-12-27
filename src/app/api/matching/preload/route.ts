import { matchingDifficulty } from '@/lib/game/levels';
import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { findAttempt, resumeAttempt, startAttempt, gameError, shuffle } from '@/lib/game/server';
import { sampleOffsets, uniqueMatchingPairs } from '@/lib/game/matching-bank';

const schema = z.object({ pairCount: z.number().int().min(3).max(10).default(6), topic: z.string().max(100).optional(), level: z.number().int().min(1).max(5).default(1) });

async function sampleBank(topic: string | undefined, difficulty?: string) {
  const admin = createAdminSupabaseClient();
  const base = () => {
    let query = admin.from('questions').select('match_pairs').eq('type', 'match_pairs').eq('review_status', 'approved');
    if (topic) query = query.eq('topic', topic);
    if (difficulty) query = query.eq('difficulty', difficulty);
    return query;
  };
  let countQuery = admin.from('questions').select('id', { count: 'exact', head: true }).eq('type', 'match_pairs').eq('review_status', 'approved');
  if (topic) countQuery = countQuery.eq('topic', topic);
  if (difficulty) countQuery = countQuery.eq('difficulty', difficulty);
  const { count, error } = await countQuery;
  if (error) throw new Error(error.message);
  if (!count) return [];
  const size = 16;
  const windows = await Promise.all(sampleOffsets(count, size, 3).map(async offset => {
    const result = await base().order('id').range(offset, Math.min(offset + size - 1, count - 1));
    if (result.error) throw new Error(result.error.message);
    return result.data ?? [];
  }));
  return windows.flat();
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid matching configuration' } }, { status: 400 });
    const existing = await findAttempt(user.id, 'matching', parsed.data.level);
    if (existing) return NextResponse.json({ success: true, data: await resumeAttempt(user.id, existing) });
    const { topic } = parsed.data;
    const pairCount = 6;
    const preferred = matchingDifficulty(parsed.data.level);
    let pairs = uniqueMatchingPairs(await sampleBank(topic, preferred), pairCount, shuffle);
    if (pairs.length < pairCount) pairs = uniqueMatchingPairs(await sampleBank(topic), pairCount, shuffle);
    if (pairs.length < pairCount) return NextResponse.json({ success: false, error: { code: 'INSUFFICIENT_PAIRS', message: 'Not enough pairs for this selection.' } }, { status: 404 });
    const payload = pairs.map(p => ({ ...p, leftId: randomUUID(), rightId: randomUUID() }));
    const started = await startAttempt(user.id, { kind: 'matching', level: parsed.data.level, payload });
    return NextResponse.json({ success: true, data: started });
  } catch (error) { return gameError(error); }
}
