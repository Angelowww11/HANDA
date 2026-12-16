import sharp from 'sharp';
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from '../src/domain/brief.js';
import { ApiError } from './policy.js';
export const CHUNK_BYTES = 600_000;
export async function validatePhoto(bytes: Buffer, type: string) {
  if (!bytes.length || bytes.length > MAX_PHOTO_BYTES)
    throw new ApiError(400, 'Use an image of 5 MB or less.');
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const webp =
    bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP';
  const avif =
    bytes.subarray(4, 8).toString() === 'ftyp' &&
    /avif|avis/.test(bytes.subarray(8, 32).toString());
  const actual = jpeg
    ? PHOTO_TYPES[0]
    : png
      ? PHOTO_TYPES[1]
      : webp
        ? PHOTO_TYPES[2]
        : avif
          ? PHOTO_TYPES[3]
          : null;
  if (!actual || actual !== type)
    throw new ApiError(
      400,
      'The file contents do not match the image type. Choose JPG, PNG, WebP, or AVIF.',
    );
  try {
    const image = sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'error' });
    const meta = await image.metadata();
    if (
      !meta.width ||
      !meta.height ||
      meta.width > 10000 ||
      meta.height > 10000 ||
      (meta.pages ?? 1) > 1
    )
      throw Error('Unsupported image dimensions.');
    // Decode all pixels; metadata alone does not detect a truncated file.
    await image.resize(32, 32, { fit: 'inside' }).toBuffer();
    return { width: meta.width, height: meta.height };
  } catch {
    throw new ApiError(
      400,
      'This image cannot open. Export a still image up to 40 megapixels, then try again.',
    );
  }
}
