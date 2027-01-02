import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ requireAuth: vi.fn() }));
vi.mock('next/server', async importOriginal => ({
  ...await importOriginal<typeof import('next/server')>(),
  connection: async () => {},
}));
vi.mock('@/lib/supabase/server', () => ({
  requireAuth: mocks.requireAuth,
  createServerSupabaseClient: vi.fn(),
  createAdminSupabaseClient: vi.fn(),
}));
import { GET } from './route';

describe('user endpoint error reporting', () => {
  afterEach(() => { vi.restoreAllMocks(); mocks.requireAuth.mockReset(); });

  it('returns 401 without reporting an expected missing session as a server error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.requireAuth.mockRejectedValue(new Error('UNAUTHORIZED'));
    const response = await GET();
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: 'UNAUTHORIZED' } });
    expect(log).not.toHaveBeenCalled();
  });

  it('still reports unexpected server failures', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('database unavailable');
    mocks.requireAuth.mockRejectedValue(error);
    expect((await GET()).status).toBe(500);
    expect(log).toHaveBeenCalledWith('Get user error:', error);
  });
});
