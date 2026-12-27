import { describe, expect, it } from 'vitest';
import { isValidProfileImageDataUrl, MAX_PROFILE_IMAGE_BYTES } from './profile-avatar';
import { imageDimensions, prepareProfilePicture } from './prepare-profile-picture';

function jpeg(bytes: number) {
  const image = Buffer.alloc(bytes);
  image.set([0xff, 0xd8, 0xff]);
  return 'data:image/jpeg;base64,' + image.toString('base64');
}

describe('profile image validation', () => {
  it('accepts the exact byte limit and rejects one byte more', () => {
    expect(isValidProfileImageDataUrl(jpeg(MAX_PROFILE_IMAGE_BYTES))).toBe(true);
    expect(isValidProfileImageDataUrl(jpeg(MAX_PROFILE_IMAGE_BYTES + 1))).toBe(false);
  });

  it('checks the declared format and rejects malformed data', () => {
    expect(isValidProfileImageDataUrl('data:image/png;base64,' + Buffer.from('89504e470d0a1a0a', 'hex').toString('base64'))).toBe(true);
    expect(isValidProfileImageDataUrl('data:image/webp;base64,' + Buffer.from('524946460000000057454250', 'hex').toString('base64'))).toBe(true);
    expect(isValidProfileImageDataUrl(jpeg(10).replace('jpeg', 'png'))).toBe(false);
    expect(isValidProfileImageDataUrl('data:image/jpeg;base64,!!!')).toBe(false);
    expect(isValidProfileImageDataUrl('https://example.com/photo.jpg')).toBe(false);
  });

  it('reads image dimensions before decoding and rejects unsupported files', async () => {
    const header = Buffer.alloc(24);
    Buffer.from('89504e470d0a1a0a', 'hex').copy(header);
    header.writeUInt32BE(4000, 16);
    header.writeUInt32BE(3000, 20);
    expect(imageDimensions(header)).toEqual({ width: 4000, height: 3000 });
    await expect(prepareProfilePicture(new File(['bad'], 'photo.heic', { type: 'image/heic' }))).rejects.toThrow('JPEG, PNG or WebP');
    await expect(prepareProfilePicture(new File(['bad'], 'photo.png', { type: 'image/png' }))).rejects.toThrow('could not be read');
  });
});
