import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(), gameAction: vi.fn(), gameError: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ requireAuth: mocks.requireAuth, createServerSupabaseClient: vi.fn() }));
vi.mock('@/lib/game/server', () => ({ gameAction: mocks.gameAction, gameError: mocks.gameError }));
vi.mock('./preload/route', () => ({ POST: vi.fn() }));
import { PATCH } from './route';

const sessionId = '00000000-0000-4000-8000-000000000001';
const questionId = '00000000-0000-4000-8000-000000000002';
const request = (body: unknown) => new Request('http://localhost/api/quiz', {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
}) as Parameters<typeof PATCH>[0];

describe('quiz submission recovery', () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.requireAuth.mockResolvedValue({ id: 'player' }); });

  it('forwards retries to the authoritative action with the same identity and answer', async () => {
    mocks.gameAction
      .mockResolvedValueOnce({ isCorrect: true, xpEarned: 10, totalXp: 10 })
      .mockResolvedValueOnce({ isCorrect: true, xpEarned: 0, totalXp: 10 });
    const body = { sessionId, questionId, selectedOptionId: 'a', userId: 'other', kind: 'matching' };
    const first = await PATCH(request(body));
    const retry = await PATCH(request(body));
    expect((await first.json()).data.xpEarned).toBe(10);
    expect((await retry.json()).data.xpEarned).toBe(0);
    const args = ['player', 'answer', { sessionId, questionId, selectedOptionId: 'a', kind: 'quiz' }];
    expect(mocks.gameAction.mock.calls).toEqual([args, args]);
  });

  it('forwards completion retries without calculating rewards in the route', async () => {
    mocks.gameAction.mockResolvedValue({ passed: true, completionBonus: 0, totalXp: 120 });
    const response = await PATCH(request({ sessionId, complete: true }));
    expect(mocks.gameAction).toHaveBeenCalledWith('player', 'complete', { sessionId, complete: true, kind: 'quiz' });
    expect((await response.json()).data.completionBonus).toBe(0);
  });

  it('rejects invalid submissions before calling the game action', async () => {
    const response = await PATCH(request({ sessionId, questionId, selectedOptionId: '' }));
    expect(response.status).toBe(400);
    expect(mocks.gameAction).not.toHaveBeenCalled();
  });
});
