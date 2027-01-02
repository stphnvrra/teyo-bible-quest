import { describe, expect, it } from 'vitest';
import { trustedClientAddress } from './client-address';

const request = (headers: Record<string, string>) => new Request('https://example.com', { headers });

describe('trusted client addresses', () => {
  it('uses the Vercel edge address and ignores other headers', () => {
    expect(trustedClientAddress(request({ 'x-forwarded-for': '192.0.2.1', 'x-real-ip': '192.0.2.2' }), true)).toBe('192.0.2.1');
    expect(trustedClientAddress(request({ 'x-forwarded-for': '2001:db8::1' }), true)).toBe('2001:db8::1');
  });
  it('does not trust forwarded headers outside Vercel or malformed chains', () => {
    expect(trustedClientAddress(request({ 'x-forwarded-for': '192.0.2.1' }), false)).toBe('unknown');
    expect(trustedClientAddress(request({ 'x-forwarded-for': '192.0.2.1, 192.0.2.2' }), true)).toBe('unknown');
    expect(trustedClientAddress(request({ 'x-real-ip': '192.0.2.1' }), true)).toBe('unknown');
  });
});
