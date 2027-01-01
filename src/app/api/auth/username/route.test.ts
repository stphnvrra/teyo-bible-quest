import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';

const mocks = vi.hoisted(() => ({
  allow: vi.fn(),
  maybeSingle: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  from: vi.fn(),
}));

vi.mock('@/lib/supabase/auth-limit', () => ({ allowAuthAttempt: mocks.allow }));
vi.mock('@/lib/supabase/server', () => ({
  createAdminSupabaseClient: () => ({ from: mocks.from }),
}));

function request(username: string) {
  return new NextRequest('http://localhost/api/auth/username', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

describe('username availability', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.allow.mockResolvedValue(true);
    mocks.from.mockReturnValue({ select: mocks.select });
    mocks.select.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle });
  });

  it('checks the lowercase name and reports an existing name as taken', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { id: 'existing' }, error: null });
    const response = await POST(request('David_Quest'));
    expect(mocks.eq).toHaveBeenCalledWith('username', 'david_quest');
    expect(await response.json()).toEqual({ available: false });
  });

  it('reports an unused name as available', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await (await POST(request('New_Quest'))).json()).toEqual({ available: true });
  });

  it('rejects invalid names and rate-limited requests', async () => {
    expect((await POST(request('a!'))).status).toBe(400);
    mocks.allow.mockResolvedValue(false);
    expect((await POST(request('valid_name'))).status).toBe(429);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('fails closed if the database lookup fails', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: 'unavailable' } });
    expect((await POST(request('valid_name'))).status).toBe(500);
  });
});
