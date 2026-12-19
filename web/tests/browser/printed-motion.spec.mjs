import { test, expect } from '@playwright/test';
for (const width of [390, 1440]) {
  test(`the introduction reveals its rectangular photographs reversibly and keeps its copy legible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.manifesto-solid')).toHaveText([
      'FROM A LITTLE IDEA',
      'to a lasting',
      'memory.',
    ]);
    for (const selector of ['.venue-portrait', '.venue-detail']) {
      const image = page.locator(`${selector} .event-photo`);
      await image.evaluate((el) =>
        scrollTo({
          top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.25,
          behavior: 'instant',
        }),
      );
      await expect(image).toHaveCSS('clip-path', /^inset\((?:0(?:px|%)? ?){1,4}\)$/);
      await expect.poll(() => image.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
      await expect
        .poll(() => image.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0))
        .toBe(true);
      expect(
        await image.evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m12)),
      ).toBeLessThan(0.01);
    }
    await page.locator('.venue-lead').scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.locator('.venue-lead').evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}

test('the integrated headline keeps a readable static composition under reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#venue');
  await expect(page.locator('.manifesto-solid')).toHaveCount(3);
  const geometry = await page.locator('.manifesto-solid').evaluateAll((nodes) =>
    nodes.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        visible: r.width > 0,
        transform: getComputedStyle(el).transform,
      };
    }),
  );
  expect(geometry.every((g) => g.visible && g.left > -1 && g.right < 1440)).toBe(true);
  expect(
    await page.locator('.venue-portrait img').evaluate((el) => getComputedStyle(el).transform),
  ).toBe('none');
});
