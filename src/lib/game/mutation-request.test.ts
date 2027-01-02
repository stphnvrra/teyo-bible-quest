import { describe, expect, it } from 'vitest';
import { rejectInvalidGameMutation } from './mutation-request';

function request(headers: Record<string, string>) {
  return new Request('https://game.example/api/quiz', { method: 'PATCH', headers, body: '{}' });
}

describe('game mutation request validation', () => {
  it('accepts same-origin JSON and authenticated non-browser JSON clients', () => {
    expect(rejectInvalidGameMutation(request({ origin: 'https://game.example', 'content-type': 'application/json; charset=utf-8' }))).toBeNull();
    expect(rejectInvalidGameMutation(request({ 'content-type': 'application/json' }))).toBeNull();
  });

  const crossOriginHeaders: Record<string, string>[] = [
    { origin: 'https://other.example', 'content-type': 'application/json' },
    { origin: 'null', 'content-type': 'application/json' },
    { origin: 'https://game.example/path', 'content-type': 'application/json' },
    { 'sec-fetch-site': 'same-site', 'content-type': 'application/json' },
    { 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' },
  ];
  it.each(crossOriginHeaders)('rejects cross-origin requests %j', headers => {
    expect(rejectInvalidGameMutation(request(headers))?.status).toBe(403);
  });

  it('rejects simple form and text requests', () => {
    expect(rejectInvalidGameMutation(request({ 'content-type': 'text/plain' }))?.status).toBe(415);
    expect(rejectInvalidGameMutation(request({ 'content-type': 'application/x-www-form-urlencoded' }))?.status).toBe(415);
  });
});
