import sharp from 'sharp';
import { isValidProfileImageDataUrl, MAX_PROFILE_IMAGE_BYTES } from './profile-avatar';

// Bound decoding work even when a caller bypasses browser compression.
export const MAX_PROFILE_UPLOAD_BYTES = 3_000_000;
export const MAX_PROFILE_UPLOAD_DATA_URL = 4_000_040;

export async function prepareStoredProfilePicture(value: string): Promise<string> {
  if (value.length > MAX_PROFILE_UPLOAD_DATA_URL) throw new Error('Profile picture upload is too large.');
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) throw new Error('Choose a JPEG, PNG or WebP picture.');
  const input = Buffer.from(match[2], 'base64');
  if (!input.length || input.length > MAX_PROFILE_UPLOAD_BYTES || input.toString('base64') !== match[2]) {
    throw new Error('Profile picture upload is invalid or too large.');
  }
  try {
    const options = { limitInputPixels: 24_000_000, failOn: 'error' as const };
    const metadata = await sharp(input, options).metadata();
    if (metadata.format !== match[1] || (metadata.pages ?? 1) > 1) throw new Error('Invalid image format');
    for (const dimension of [1024, 768, 512]) {
      for (const quality of [85, 70, 50]) {
        const output = await sharp(input, options).rotate()
          .resize(dimension, dimension, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality }).toBuffer();
        if (output.length > MAX_PROFILE_IMAGE_BYTES) continue;
        const result = 'data:image/webp;base64,' + output.toString('base64');
        if (isValidProfileImageDataUrl(result)) return result;
      }
    }
  } catch {
    throw new Error('This picture could not be processed. Choose another image.');
  }
  throw new Error('This picture could not be reduced below 1 MB.');
}
