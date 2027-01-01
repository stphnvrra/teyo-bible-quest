import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PATCH } from './route';

const mocks = vi.hoisted(() => ({
  update: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn(), prepare: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  requireAuth: async () => ({ id: 'test-user' }),
  createServerSupabaseClient: async () => ({ from: () => ({ update: mocks.update }) }),
  createAdminSupabaseClient: vi.fn(),
}));
vi.mock('@/lib/prepare-stored-profile-picture', () => ({
  MAX_PROFILE_UPLOAD_DATA_URL: 4_000_040,
  prepareStoredProfilePicture: mocks.prepare,
}));
vi.mock('@/lib/game/server', () => ({ gameError: () => new Response(null, { status: 500 }) }));

function request(avatarUrl: string | null) {
  return new NextRequest('http://localhost/api/user', {
    method: 'PATCH', body: JSON.stringify({ avatarUrl }),
  });
}

describe('profile picture replacement', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.update.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ select: mocks.select });
    mocks.select.mockReturnValue({ single: mocks.single });
    mocks.single.mockResolvedValue({ error: null });
  });

  it('replaces the single stored value with the processed picture', async () => {
    mocks.prepare.mockResolvedValue('processed-photo');
    const response = await PATCH(request('new-photo'));
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ avatar_url: 'processed-photo' });
    expect(mocks.eq).toHaveBeenCalledWith('id', 'test-user');
    expect(await response.json()).toMatchObject({ avatarUrl: 'processed-photo' });
  });

  it('clears the stored value on removal', async () => {
    expect((await PATCH(request(null))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ avatar_url: null });
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it('leaves the old picture untouched when processing fails', async () => {
    mocks.prepare.mockRejectedValue(new Error('invalid image'));
    expect((await PATCH(request('bad-photo'))).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
