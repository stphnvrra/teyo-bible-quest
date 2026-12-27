import { MAX_PROFILE_IMAGE_BYTES } from './profile-avatar';

const MAX_SOURCE_BYTES = 64_000_000;
const MAX_SOURCE_PIXELS = 64_000_000;
const MAX_DIMENSION = 1024;
const SUPPORTED = ['image/jpeg', 'image/png', 'image/webp'];

type Dimensions = { width: number; height: number };

/** Read dimensions before decoding so unusually large images can be rejected early. */
export function imageDimensions(bytes: Uint8Array): Dimensions | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (start: number, length: number) => String.fromCharCode(...bytes.subarray(start, start + length));
  if (bytes.length >= 24 && text(0, 8) === '\x89PNG\r\n\x1a\n') {
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (bytes.length >= 30 && text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') {
    const kind = text(12, 4);
    if (kind === 'VP8X') {
      const uint24 = (offset: number) => bytes[offset] | bytes[offset + 1] << 8 | bytes[offset + 2] << 16;
      return { width: 1 + uint24(24), height: 1 + uint24(27) };
    }
    if (kind === 'VP8 ' && text(23, 3) === '\x9d\x01\x2a') {
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    }
    if (kind === 'VP8L' && bytes[20] === 0x2f) {
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset++] !== 0xff) return null;
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) return null;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) return null;
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > bytes.length) return null;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 7) {
        return { height: view.getUint16(offset + 3), width: view.getUint16(offset + 5) };
      }
      offset += length;
    }
  }
  return null;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('Could not compress this picture. Try another image.'));
  }, type, quality));
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the picture.'));
    reader.onerror = () => reject(new Error('Could not read the picture.'));
    reader.readAsDataURL(blob);
  });
}

export async function prepareProfilePicture(file: File): Promise<{ dataUrl: string; size: number }> {
  if (!SUPPORTED.includes(file.type)) throw new Error('Choose a JPEG, PNG or WebP image. HEIC and HEIF are not supported.');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('This image is too large to process safely. Choose a file under 64 MB.');
  const header = new Uint8Array(await file.slice(0, 1_048_576).arrayBuffer());
  const dimensions = imageDimensions(header);
  if (!dimensions?.width || !dimensions.height) throw new Error('This image could not be read. Choose another picture.');
  if (dimensions.width * dimensions.height > MAX_SOURCE_PIXELS) throw new Error('This image has too many pixels to process safely. Choose a smaller picture.');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This image could not be decoded. Choose another picture.');
  }
  const canvas = document.createElement('canvas');
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable on this device.');
    let scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 8; attempt++, scale *= .8) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [.9, .75, .6, .45]) {
        let blob = await toBlob(canvas, 'image/webp', quality);
        if (blob.type !== 'image/webp') {
          context.globalCompositeOperation = 'destination-over';
          context.fillStyle = '#fff9e9';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.globalCompositeOperation = 'source-over';
          blob = await toBlob(canvas, 'image/jpeg', quality);
        }
        if (['image/webp', 'image/jpeg'].includes(blob.type) && blob.size > 0 && blob.size <= MAX_PROFILE_IMAGE_BYTES) {
          return { dataUrl: await toDataUrl(blob), size: blob.size };
        }
      }
    }
    throw new Error('The picture could not be reduced below 1 MB. Choose another image.');
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
