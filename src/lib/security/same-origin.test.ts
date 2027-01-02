import { describe, expect, it } from 'vitest';
import { isSameOriginMutation, rejectCrossOriginMutation } from './same-origin';

function request(headers: Record<string, string>) {
  return new Request('https://quest.example/api/example', { method: 'POST', headers });
}

describe('mutation origin checks', () => {
  it('accepts same-origin browser and authenticated non-browser requests', () => {
    expect(isSameOriginMutation(request({ origin: 'https://quest.example', 'sec-fetch-site': 'same-origin' }))).toBe(true);
    expect(isSameOriginMutation(request({}))).toBe(true);
  });
  it('rejects cross-origin, same-site, malformed and opaque origins', async () => {
    const cases: Record<string, string>[] = [
      { origin: 'https://evil.example' },
      { origin: 'https://quest.example', 'sec-fetch-site': 'cross-site' },
      { origin: 'https://quest.example', 'sec-fetch-site': 'same-site' },
      { origin: 'null' },
      { origin: 'https://quest.example/path' },
      { origin: 'not a URL' },
    ];
    for (const headers of cases) {
      const response = rejectCrossOriginMutation(request(headers));
      expect(response?.status).toBe(403);
      expect(await response?.json()).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } });
    }
  });
  it('uses the public host supplied by the proxy', () => {
    expect(isSameOriginMutation(request({ host: 'public.example', origin: 'https://public.example' }))).toBe(true);
  });
});
