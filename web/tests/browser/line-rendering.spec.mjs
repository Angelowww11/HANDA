import { test, expect } from '@playwright/test';
import sharp from 'sharp';

test('the heritage stroke remains continuous and clears the business counter', async ({ page }) => {
  // A completed line checks pixel continuity. The replay check measures its draw.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#venue');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('[data-section="venue"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  const section = page.locator('.celebration-thread');
  await section.evaluate((el) => scrollTo(0, scrollY + el.getBoundingClientRect().top - 140));
  await expect
    .poll(() =>
      page
        .locator('.thread-draw')
        .evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
    )
    .toBeLessThan(0.01);
  // Sample the actual path geometry, then allow a small tolerance for ambient movement.
  const points = await page.locator('.thread-draw').evaluate((path) => {
    const matrix = path.getScreenCTM();
    const length = path.getTotalLength();
    const counter = document.querySelector('.venue-business-history').getBoundingClientRect();
    if (path.getBoundingClientRect().bottom > counter.top)
      throw Error('Stroke crosses the business counter');
    return Array.from({ length: 250 }, (_, i) => {
      const point = path.getPointAtLength((length * i) / 249).matrixTransform(matrix);
      return { x: point.x, y: point.y };
    }).filter((p) => p.y > 90 && p.y < innerHeight - 5 && p.x > 0 && p.x < innerWidth);
  });
  expect(points.length).toBeGreaterThan(5);
  const png = await page.screenshot({ path: '../qa/restored-continuous-thread.png' });
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const hits = points.map((p) => {
    for (let y = Math.round(p.y) - 5; y <= Math.round(p.y) + 5; y++)
      for (let x = Math.round(p.x) - 5; x <= Math.round(p.x) + 5; x++) {
        if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
        const i = (y * info.width + x) * info.channels;
        if (data[i] < 185 && data[i + 1] < 195 && data[i + 2] < 180 && data[i + 1] >= data[i])
          return true;
      }
    return false;
  });
  expect(hits.filter(Boolean).length / hits.length).toBeGreaterThan(0.9);
});
