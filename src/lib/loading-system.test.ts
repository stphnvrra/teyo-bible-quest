import { afterEach, describe, expect, it, vi } from 'vitest';
import { devotionalMessages, selectDevotionalIndex } from './devotional-messages';
import { fetchWithTimeout } from './network-request';

describe('loading system handoff', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps valid reflections available until the request resolves', async () => {
    let resolveResponse!: (response: Response) => void;
    const response = new Response('ready');
    const fetch = vi.fn(() => new Promise<Response>(resolve => { resolveResponse = resolve; }));
    vi.stubGlobal('fetch', fetch);

    const request = fetchWithTimeout('/api/quest');
    const first = selectDevotionalIndex(null, () => 0);
    const next = selectDevotionalIndex(first, () => 0);
    expect(devotionalMessages[first]).toBeDefined();
    expect(devotionalMessages[next]).toBeDefined();
    expect(next).not.toBe(first);
    expect(fetch).toHaveBeenCalledTimes(1);

    resolveResponse(response);
    await expect(request).resolves.toBe(response);
  });

  it('allows a new request after a failure without repeating the reflection', async () => {
    const fetch = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(new Response('ready'));
    vi.stubGlobal('fetch', fetch);

    const first = selectDevotionalIndex(null, () => 0.5);
    await expect(fetchWithTimeout('/api/quest')).rejects.toThrow('Could not connect');
    const next = selectDevotionalIndex(first, () => 0.5);
    expect(next).not.toBe(first);
    expect(devotionalMessages[next]).toBeDefined();
    await expect(fetchWithTimeout('/api/quest')).resolves.toBeInstanceOf(Response);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
