import { randomUUID } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { gameAction, gameError, shuffle } from '@/lib/game/server';

const schema = z.object({ pairCount: z.number().int().min(3).max(10).default(6), topic: z.string().max(100).optional(), level: z.number().int().min(1).max(5).default(1) });

const getMatchingBank = unstable_cache(async (topic: string) => {
  const admin = createAdminSupabaseClient();
  let query = admin.from('questions').select('match_pairs,difficulty').eq('type', 'match_pairs').eq('review_status', 'approved');
  if (topic) query = query.eq('topic', topic);
  const { data, error } = await query.order('id').limit(1000);
  if (error) throw new Error(error.message);
  return data ?? [];
}, ['approved-matching-bank-v2'], { revalidate: 300, tags: ['questions'] });

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid matching configuration' } }, { status: 400 });
    const { topic } = parsed.data;
    const pairCount = 6;
    const data = await getMatchingBank(topic ?? '');
    const pairs: { left: string; right: string }[] = [];
    const leftSeen = new Set<string>(), rightSeen = new Set<string>();
    const preferred = parsed.data.level >= 4 ? 'hard' : 'medium';
    const rows = shuffle(data ?? []).sort((a, b) => Number(b.difficulty === preferred) - Number(a.difficulty === preferred));
    for (const row of rows) {
      if (!Array.isArray(row.match_pairs)) continue;
      for (const item of shuffle(row.match_pairs)) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const { left, right } = item;
        if (typeof left !== 'string' || typeof right !== 'string' || !left.trim() || !right.trim()) continue;
        if (leftSeen.has(left.trim()) || rightSeen.has(right.trim())) continue;
        leftSeen.add(left.trim()); rightSeen.add(right.trim());
        pairs.push({ left, right });
      }
    }
    if (pairs.length < pairCount) return NextResponse.json({ success: false, error: { code: 'INSUFFICIENT_PAIRS', message: 'Not enough pairs for this selection.' } }, { status: 404 });
    const payload = pairs.slice(0, pairCount).map(p => ({ ...p, leftId: randomUUID(), rightId: randomUUID() }));
    const started = await gameAction(user.id, 'start', { kind: 'matching', level: parsed.data.level, payload }) as { sessionId: string; level: number; totalXp: number };
    return NextResponse.json({ success: true, data: {
      ...started, session: { totalPairs: payload.length },
      leftItems: payload.map(p => ({ id: p.leftId, text: p.left })),
      rightItems: shuffle(payload.map(p => ({ id: p.rightId, text: p.right }))),
    } });
  } catch (error) { return gameError(error); }
}
