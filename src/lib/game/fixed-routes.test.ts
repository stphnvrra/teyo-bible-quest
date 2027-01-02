import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), find: vi.fn(), resume: vi.fn(), start: vi.fn(), rpc: vi.fn(), admin: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ requireAuth: mocks.auth, createAdminSupabaseClient: mocks.admin }));
vi.mock('@/lib/game/server', () => ({
  findAttempt: mocks.find, resumeAttempt: mocks.resume, startAttempt: mocks.start, gameRpc: mocks.rpc,
  gameError: (error: Error) => Response.json({ error: error.message }, { status: 400 }),
}));
import { POST as quiz } from '@/app/api/quiz/preload/route';
import { POST as matching } from '@/app/api/matching/preload/route';

const request = (body: unknown) => new Request('http://localhost/api', {
  method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
}) as NextRequest;
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({
  position: i + 1, content: { id: 'source-' + i, privateAnswer: 'server only' },
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ id: 'player' });
  mocks.find.mockResolvedValue(null);
  mocks.start.mockResolvedValue({ sessionId: 'safe-session' });
});

describe('fixed level routes', () => {
  it('rejects malformed JSON instead of starting a default quiz', async () => {
    const malformed = new NextRequest('http://localhost/api/quiz/preload', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
    });
    mocks.rpc.mockImplementation((name: string) => Promise.resolve(name === 'quest_overview'
      ? { modes: [{ mode: 'quiz', level: 1 }] } : rows(10)));
    const res = await quiz(malformed);
    expect(res.status).toBe(400);
    expect(mocks.find).not.toHaveBeenCalled();
    expect(mocks.start).not.toHaveBeenCalled();
  });

  it('rejects cross-origin game starts before accessing player data', async () => {
    const crossOrigin = new NextRequest('http://localhost/api/quiz/preload', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://other.example' },
      body: JSON.stringify({ mode: 'quiz', level: 1 }),
    });
    const res = await quiz(crossOrigin);
    expect(res.status).toBe(403);
    expect(mocks.auth).not.toHaveBeenCalled();
    expect(mocks.start).not.toHaveBeenCalled();
  });
  it.each([
    ['quiz', quiz, { mode: 'quiz' }, 10],
    ['matching', matching, {}, 6],
  ] as const)('opens the unlocked %s level when navigation has no level', async (mode, route, body, count) => {
    mocks.rpc.mockImplementation((name: string) => Promise.resolve(name === 'quest_overview'
      ? { modes: [{ mode, level: 3 }] } : rows(count)));
    const res = await route(request(body));
    expect(res.status).toBe(200);
    expect(mocks.find).toHaveBeenCalledWith('player', mode, 3);
    expect(mocks.rpc).toHaveBeenCalledWith('select_fixed_quest_items', { p_mode: mode, p_level: 3 });
    expect(mocks.start).toHaveBeenCalledWith('player', expect.objectContaining({ mode, level: 3 }));
  });
  it('starts a published quiz beyond level five with server-selected content', async () => {
    mocks.rpc.mockResolvedValue(rows(10));
    const res = await quiz(request({ mode: 'quiz', level: 42, questionCount: 10 }));
    expect(res.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith('select_fixed_quest_items', { p_mode: 'quiz', p_level: 42 });
    expect(mocks.start).toHaveBeenCalledWith('player', { kind: 'quiz', mode: 'quiz', level: 42, payload: rows(10).map(r => r.content) });
    expect(await res.json()).toEqual({ success: true, data: { sessionId: 'safe-session' } });
  });

  it('starts a published matching board beyond level five', async () => {
    mocks.rpc.mockResolvedValue(rows(6));
    const res = await matching(request({ level: 100, pairCount: 6 }));
    expect(res.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith('select_fixed_quest_items', { p_mode: 'matching', p_level: 100 });
    expect(mocks.start).toHaveBeenCalledWith('player', { kind: 'matching', mode: 'matching', level: 100, payload: rows(6).map(r => r.content) });
  });

  it('rejects unpublished or incomplete levels without starting a round', async () => {
    mocks.rpc.mockResolvedValue(rows(4));
    const res = await matching(request({ level: 999 }));
    expect(res.status).toBe(404);
    expect(mocks.start).not.toHaveBeenCalled();
  });

  it.each([
    [quiz, { mode: 'quiz', questionCount: 1 }],
    [quiz, { mode: 'daily_challenge', questionCount: 5 }],
    [matching, { pairCount: 3 }],
    [matching, { pairCount: 10 }],
  ] as const)('rejects unsupported fixed-level counts before starting a game', async (route, body) => {
    const res = await route(request(body));
    expect(res.status).toBe(400);
    expect(mocks.find).not.toHaveBeenCalled();
    expect(mocks.start).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('resumes the saved attempt without reselecting content', async () => {
    mocks.find.mockResolvedValue('existing');
    mocks.resume.mockResolvedValue({ sessionId: 'existing' });
    const res = await quiz(request({ mode: 'quiz', level: 12 }));
    expect(await res.json()).toEqual({ success: true, data: { sessionId: 'existing' } });
    expect(mocks.resume).toHaveBeenCalledWith('player', 'existing');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('keeps the existing limit for daily and practice levels', async () => {
    const res = await quiz(request({ mode: 'daily_challenge', level: 6 }));
    expect(res.status).toBe(400);
    expect(mocks.find).not.toHaveBeenCalled();
  });
});
