import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
const original = 'public/images/albertos-logo.png';
const image = await sharp(original).webp({ lossless: true, effort: 6 }).toBuffer();
const sourcePixels = await sharp(original).ensureAlpha().raw().toBuffer();
const outputPixels = await sharp(image).ensureAlpha().raw().toBuffer();
if (!sourcePixels.equals(outputPixels))
  throw Error('The lossless logo must retain every original pixel.');
await writeFile('public/images/albertos-logo.webp', image);
await sharp(original)
  .resize(32, 32)
  .png({ compressionLevel: 9 })
  .toFile('public/images/favicon.png');
console.log(`Lossless logo: ${image.length} bytes. Every decoded pixel matches the original PNG.`);
