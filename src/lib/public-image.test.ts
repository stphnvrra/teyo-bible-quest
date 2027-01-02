import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { publicImage } from './public-image';
import { publicImageManifest } from './public-image-manifest';

describe('public image cache', () => {
  it('uses content-addressed copies of every mapped image', () => {
    expect(Object.keys(publicImageManifest).length).toBeGreaterThan(10);
    for (const [source, target] of Object.entries(publicImageManifest)) {
      expect(existsSync('public' + target)).toBe(true);
      const original = readFileSync('public' + source);
      const hash = createHash('sha256').update(original).digest('hex').slice(0, 16);
      expect(target).toContain('image-' + hash + '.');
      expect(readFileSync('public' + target).equals(original)).toBe(true);
      expect(publicImage(source)).toBe(target);
    }
    expect(publicImage('https://example.com/avatar.png')).toBe('https://example.com/avatar.png');
  });

  it('only accepts same-origin public artwork for persistence', () => {
    const context = {
      self: { location: { origin: 'https://quest.test' }, addEventListener() {} },
      URL,
    };
    const accepts = runInNewContext(readFileSync('src/lib/image-cache-worker.js', 'utf8') + '\npublicImage', context) as (url: string) => boolean;
    for (const url of ['/media-cache/image-ab.webp', '/assets/scene.webp', '/_next/image?url=%2Fmedia-cache%2Fimage-ab.webp&w=640&q=75']) {
      expect(accepts(url)).toBe(true);
    }
    for (const url of ['/api/user', '/api/avatar.png', 'https://other.test/assets/a.png',
      '/_next/image?url=https%3A%2F%2Fother.test%2Favatar.png', '/assets/../api/user.png',
      '/_next/image?url=%2Fassets%2F..%2Fapi%2Fuser.png', 'data:image/png;base64,abcd']) {
      expect(accepts(url)).toBe(false);
    }
  });
});
