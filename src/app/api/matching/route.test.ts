import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(), gameAction: vi.fn(), gameRpc: vi.fn(), gameError: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('@/lib/game/server', () => ({ gameAction: mocks.gameAction, gameRpc: mocks.gameRpc, gameError: mocks.gameError }));
vi.mock('./preload/route', () => ({ POST: vi.fn() }));
import { PATCH } from './route';

const sessionId = '00000000-0000-4000-8000-000000000001';
const leftId = '00000000-0000-4000-8000-000000000002';
const rightId = '00000000-0000-4000-8000-000000000003';
const request = () => new Request('http://localhost/api/matching', {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, leftId, rightId }),
}) as Parameters<typeof PATCH>[0];

describe('matching feedback', () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.requireAuth.mockResolvedValue({ id: 'player' }); });
  it('reveals only the confirmed pair explanation', async () => {
    mocks.gameAction.mockResolvedValue({ matched: true, xpEarned: 10 });
    mocks.gameRpc.mockResolvedValue({ payload: [
      { leftId, explanation: 'Noah built an ark.', reference: 'Genesis 6:14' },
      { leftId: 'other', explanation: 'Hidden answer' },
    ] });
    const response = await PATCH(request());
    expect((await response.json()).data).toEqual({ matched: true, xpEarned: 10, explanation: 'Noah built an ark.', reference: 'Genesis 6:14' });
    expect(mocks.gameRpc).toHaveBeenCalledWith('quest_resume', { p_user_id: 'player', p_session_id: sessionId });
  });
  it('never loads explanations for an incorrect match', async () => {
    mocks.gameAction.mockResolvedValue({ matched: false, xpEarned: 0 });
    const response = await PATCH(request());
    expect((await response.json()).data).toEqual({ matched: false, xpEarned: 0 });
    expect(mocks.gameRpc).not.toHaveBeenCalled();
  });
  it('preserves the saved result if feedback loading fails', async () => {
    mocks.gameAction.mockResolvedValue({ matched: true, xpEarned: 10 });
    mocks.gameRpc.mockRejectedValue(new Error('unavailable'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await PATCH(request());
    expect((await response.json()).data).toEqual({ matched: true, xpEarned: 10 });
    log.mockRestore();
  });
});
