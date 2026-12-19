import { test, expect } from '@playwright/test';

async function move(scene, fraction) {
  await scene.evaluate((element, fraction) => {
    const pin = element.parentElement;
    const top = scrollY + pin.getBoundingClientRect().top;
    scrollTo({
      top: top + (pin.offsetHeight - element.offsetHeight) * fraction,
      behavior: 'instant',
    });
  }, fraction);
}

for (const [width, height] of [
  [1440, 1000],
  [1366, 768],
  [1280, 600],
  [1024, 640],
  [768, 1000],
  [390, 844],
  [320, 568],
]) {
  test(`the six bands and photos follow scroll in both directions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./#venue');
    const scene = page.locator('.setting-process .pin-spacer > .brief-scene');
    await expect(scene).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page
          .locator('[data-section="venue"]')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(5);
    const rows = scene.locator('.process-stage');
    await expect(rows).toHaveCount(6);
    await expect(scene.locator('a, button')).toHaveCount(0);
    await expect(rows.first()).toHaveCSS('border-top-width', '0px');
    await expect(rows.first()).toHaveCSS('border-bottom-color', 'rgb(137, 155, 135)');
    await expect(rows.locator('.venue-large-number')).toHaveText([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
    ]);

    await move(scene, 0);
    const stack = scene.locator('.brief-stack');
    await expect
      .poll(async () => (await stack.boundingBox()).height)
      .toBeGreaterThan(height * 0.81);
    const stops = [0.19, 0.34, 0.49, 0.64, 0.79, 0.96];
    for (const index of [0, 1, 2, 3, 4, 5, 4, 2, 0]) {
      await move(scene, stops[index]);
      await expect(rows.nth(index).locator('p')).toHaveCSS('opacity', '1');
      await expect
        .poll(() =>
          scene.evaluate((el) => {
            const stack = el.querySelector('.brief-stack').getBoundingClientRect();
            const photos = [...el.querySelectorAll('.brief-print')];
            return photos.findLastIndex(
              (photo) => photo.getBoundingClientRect().top <= stack.top + 1,
            );
          }),
        )
        .toBe(index);
      const bounds = await rows.nth(index).evaluate((row) => {
        const text = row.querySelector('p').getBoundingClientRect();
        const clip = row.querySelector('.brief-description').getBoundingClientRect();
        return {
          visible: text.bottom <= clip.bottom + 1 && text.right <= innerWidth,
          filled: new DOMMatrix(getComputedStyle(row, '::before').transform).a,
        };
      });
      expect(bounds.visible).toBe(true);
      expect(bounds.filled).toBeGreaterThan(0.97);
      const last = await rows.last().boundingBox();
      expect(last.y + last.height).toBeLessThanOrEqual(height + 1);
      expect(Math.abs((await scene.boundingBox()).y)).toBeLessThan(2);
      const print = await stack.boundingBox();
      if (width >= 768) expect(print.width).toBeLessThan(width * 0.4);
      else expect(print.height).toBeLessThan(height * 0.5);
    }
    await move(scene, 1.1);
    await expect.poll(async () => (await scene.boundingBox()).y).toBeLessThan(-height * 0.25);
  });
}
