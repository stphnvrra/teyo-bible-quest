import { describe, expect, it, vi } from 'vitest';
import { createHealthCheck } from './health';

describe('health checks', () => {
  it('coalesces concurrent checks, caches briefly and requests no profile rows', async () => {
    let time = 100;
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
    const check = createHealthCheck({ url: 'https://example.supabase.co', key: 'public', fetcher, now: () => time });
    expect(await Promise.all([check(), check()])).toEqual([true, true]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(String(fetcher.mock.calls[1]?.[0])).toContain('profiles?select=id&limit=0');
    expect(await check()).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
    time += 15_001;
    expect(await check()).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it('fails closed for missing configuration, errors and unavailable dependencies', async () => {
    expect(await createHealthCheck({})()).toBe(false);
    const failed = vi.fn(async () => new Response(null, { status: 503 }));
    expect(await createHealthCheck({ url: 'https://example.test', key: 'public', fetcher: failed })()).toBe(false);
    const offline = vi.fn(async () => { throw new Error('offline'); });
    expect(await createHealthCheck({ url: 'https://example.test', key: 'public', fetcher: offline })()).toBe(false);
  });
});
