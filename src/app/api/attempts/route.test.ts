import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(), resumeAttempt: vi.fn(), gameRpc: vi.fn(), gameError: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('@/lib/game/server', () => ({
  resumeAttempt: mocks.resumeAttempt, gameRpc: mocks.gameRpc, gameError: mocks.gameError,
}));
import { POST } from './route';

const sessionId = '00000000-0000-4000-8000-000000000001';
const request = (body: unknown) => new Request('http://localhost/api/attempts', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
}) as Parameters<typeof POST>[0];

describe('attempt recovery endpoint', () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.requireAuth.mockResolvedValue({ id: 'signed-in-player' }); });

  it('uses the authenticated account and returns private, non-cacheable data', async () => {
    mocks.resumeAttempt.mockResolvedValue({ sessionId, totalXp: 30 });
    const response = await POST(request({ sessionId, userId: 'another-player' }));
    expect(mocks.resumeAttempt).toHaveBeenCalledWith('signed-in-player', sessionId);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ success: true, data: { sessionId, totalXp: 30 } });
  });

  it('rejects malformed attempt IDs before reading game data', async () => {
    const response = await POST(request({ sessionId: 'invalid' }));
    expect(response.status).toBe(400);
    expect(mocks.resumeAttempt).not.toHaveBeenCalled();
  });

  it('does not resume when authentication fails', async () => {
    mocks.requireAuth.mockRejectedValue(new Error('UNAUTHORIZED'));
    mocks.gameError.mockReturnValue(new Response(null, { status: 401 }));
    const response = await POST(request({ sessionId }));
    expect(response.status).toBe(401);
    expect(mocks.resumeAttempt).not.toHaveBeenCalled();
    expect(mocks.gameError).toHaveBeenCalledWith(expect.objectContaining({ message: 'UNAUTHORIZED' }));
  });

  it('preserves the server error for a missing or finished attempt', async () => {
    const error = new Error('ROUND_FINISHED');
    mocks.resumeAttempt.mockRejectedValue(error);
    mocks.gameError.mockReturnValue(new Response(null, { status: 409 }));
    const response = await POST(request({ sessionId }));
    expect(response.status).toBe(409);
    expect(mocks.gameError).toHaveBeenCalledWith(error);
  });
});
