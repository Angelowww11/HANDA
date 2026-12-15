import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const images = fileURLToPath(new URL('../public/images/', import.meta.url));
for (const width of [768, 1440]) {
  await sharp(join(images, 'wedding-hero.png'))
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toFile(join(images, `wedding-${width}.webp`));
}
const sheet = join(images, 'occasion-photos.png');
const { width, height } = await sharp(sheet).metadata();
const w = Math.floor(width / 2),
  h = Math.floor(height / 2);
for (const [name, left, top] of [
  ['debut', 0, 0],
  ['birthday', w, 0],
  ['corporate', 0, h],
  ['family', w, h],
]) {
  await sharp(sheet)
    .extract({ left, top, width: w, height: h })
    .webp({ quality: 84, effort: 6 })
    .toFile(join(images, `occasion-${name}.webp`));
}
