import { describe, expect, it } from 'vitest';
import { authHref, safeReturnPath } from './return-path';

describe('authentication return paths', () => {
  it('preserves internal game destinations and saved attempt parameters', () => {
    const path = '/quiz?mode=quiz&level=2&attempt=abc';
    expect(safeReturnPath(path)).toBe(path);
    expect(authHref('/register', path)).toBe('/register?redirect=' + encodeURIComponent(path));
  });
  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/%2f%2fevil.example',
    '/login', '/quiz\nLocation: evil', '/other'])('rejects %s', value => {
    expect(safeReturnPath(value)).toBe('/dashboard');
  });
});
