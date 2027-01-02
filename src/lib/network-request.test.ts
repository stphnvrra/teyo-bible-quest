import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWithTimeout } from './network-request';

afterEach(() => vi.unstubAllGlobals());

describe('bounded requests', () => {
  it('passes the caller options and a timeout signal to fetch', async () => {
    const response = new Response('{}');
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetch);
    expect(await fetchWithTimeout('/api/test', { method: 'POST' })).toBe(response);
    expect(fetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({ method: 'POST', signal: expect.any(AbortSignal) }));
  });
  it('reports connection failures without leaking technical details', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('internal detail')));
    await expect(fetchWithTimeout('/api/test')).rejects.toThrow('Could not connect');
  });
  it('preserves caller cancellation', async () => {
    const controller = new AbortController();
    controller.abort();
    const error = new Error('aborted');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));
    await expect(fetchWithTimeout('/api/test', { signal: controller.signal })).rejects.toBe(error);
  });
  it('reports a timeout', async () => {
    vi.stubGlobal('fetch', vi.fn((_input, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    })));
    // Keep the event loop alive while the native timeout signal fires.
    const keepAlive = setTimeout(() => {}, 1000);
    try { await expect(fetchWithTimeout('/api/test', {}, 10)).rejects.toThrow('timed out'); }
    finally { clearTimeout(keepAlive); }
  });
});
