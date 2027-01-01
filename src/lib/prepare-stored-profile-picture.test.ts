import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { prepareStoredProfilePicture } from './prepare-stored-profile-picture';
import { isValidProfileImageDataUrl, MAX_PROFILE_IMAGE_BYTES } from './profile-avatar';

describe('server profile picture processing', () => {
  it('compresses a real oversized PNG to a valid WebP within 1 MB', async () => {
    const png = await sharp(randomBytes(900 * 900 * 3), {
      raw: { width: 900, height: 900, channels: 3 },
    }).png().toBuffer();
    expect(png.length).toBeGreaterThan(MAX_PROFILE_IMAGE_BYTES);
    const result = await prepareStoredProfilePicture('data:image/png;base64,' + png.toString('base64'));
    expect(isValidProfileImageDataUrl(result)).toBe(true);
    const bytes = Buffer.from(result.split(',')[1], 'base64');
    expect(bytes.length).toBeLessThanOrEqual(MAX_PROFILE_IMAGE_BYTES);
    expect((await sharp(bytes).metadata()).format).toBe('webp');
  });

  it('rejects corrupt images and mismatched MIME types', async () => {
    await expect(prepareStoredProfilePicture('data:image/png;base64,' + Buffer.from('bad').toString('base64'))).rejects.toThrow();
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'red' } }).png().toBuffer();
    await expect(prepareStoredProfilePicture('data:image/jpeg;base64,' + png.toString('base64'))).rejects.toThrow();
  });
});
