export const MAX_PROFILE_IMAGE_BYTES = 1_000_000;

/** Validate the actual bytes as well as the declared type before saving. */
export function isValidProfileImageDataUrl(value: string): boolean {
  if (value.length > 1_333_360) return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > MAX_PROFILE_IMAGE_BYTES || bytes.toString('base64') !== match[2]) return false;
  if (match[1] === 'jpeg') return bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
  if (match[1] === 'png') return bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
}
