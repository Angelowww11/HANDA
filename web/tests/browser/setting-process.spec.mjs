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
  [1866, 878],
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
    const line = await rows.nth(1).evaluate((row) => {
      const rule = getComputedStyle(row, '::after');
      return {
        color: rule.backgroundColor,
        thickness: parseFloat(rule.height) * new DOMMatrix(rule.transform).d,
      };
    });
    expect(line).toEqual({ color: 'rgb(137, 155, 135)', thickness: 0.5 });
    await expect(rows.locator('h3')).toHaveText([
      'Occasion',
      'Style',
      'Venue',
      'Inspiration',
      'Contact',
      'Review',
    ]);

    await move(scene, 0);
    const stack = scene.locator('.brief-stack');
    await expect
      .poll(async () => (await stack.boundingBox()).height)
      .toBeGreaterThan(height * 0.81);
    const stops = [0.19, 0.34, 0.49, 0.64, 0.79, 0.96];
    for (const index of [0, 1, 2, 3, 4, 5, 4, 2, 0]) {
      await move(scene, stops[index]);
      await expect(rows.nth(index)).toHaveCSS('--arrive', '1');
      await expect(rows.nth(index)).toHaveCSS('--wash', '1');
      if (index < 5) await expect(rows.nth(index + 1)).toHaveCSS('--arrive', '0');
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
      const visibleHeadings = await rows.evaluateAll((items) =>
        items.flatMap((item) => {
          const heading = item.querySelector('h3');
          const rect = heading.getBoundingClientRect();
          return document.elementFromPoint(rect.left + 10, rect.top + rect.height / 2) === heading
            ? [heading.textContent]
            : [];
        }),
      );
      const titles = await rows.locator('h3').allTextContents();
      expect(visibleHeadings).toEqual(titles.slice(Math.max(0, index - 2), index + 1));
      const text = await rows.nth(index).locator('p').boundingBox();
      expect(text.y + text.height).toBeLessThan(height);
      expect(text.x + text.width).toBeLessThan(width);
      if (width >= 768) expect(text.x).toBeCloseTo((await scene.boundingBox()).width / 2, 0);
      if (index === 2 && width === 1866) {
        const first = rows.first().locator('h3');
        await first.hover();
        const highlight = first.locator('..');
        await expect
          .poll(() =>
            highlight.evaluate((el) => new DOMMatrix(getComputedStyle(el, '::before').transform).a),
          )
          .toEqual(1);
        expect(
          await highlight.evaluate((el) => parseFloat(getComputedStyle(el, '::before').height)),
        ).toBeCloseTo((await first.boundingBox()).height, 0);
        await page.mouse.move(1, 1);
      }
      expect(Math.abs((await scene.boundingBox()).y)).toBeLessThan(2);
      const print = await stack.boundingBox();
      if (width >= 768) expect(print.width).toBeLessThan(width * 0.4);
      else expect(print.height).toBeLessThan(height * 0.5);
    }
    await move(scene, 1.1);
    await expect.poll(async () => (await scene.boundingBox()).y).toBeLessThan(-height * 0.25);
  });
}
