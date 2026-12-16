import { test, expect } from '@playwright/test';
for (const width of [390, 1440]) {
  test(`integrated headline rows and left-to-right photographs replay at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page
          .locator('[data-section="venue"]')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(5);
    await expect(page.locator('.venue-kinetic-row')).toHaveCount(3);
    await expect(page.locator('.venue-type-band')).toHaveCount(0);
    await expect(page.locator('.manifesto-solid')).toHaveText([
      'FROM A LITTLE IDEA',
      'to a lasting',
      'memory.',
    ]);
    await expect(
      page.getByRole('heading', { name: 'FROM A LITTLE IDEA to a lasting memory.', exact: true }),
    ).toBeVisible();
    const row = page.locator('.kinetic-row-1');
    const geometry = await row.evaluate((el) => {
      const ink = el.querySelector('.manifesto-solid').getBoundingClientRect();
      const outline = el.querySelector('.manifesto-outline').getBoundingClientRect();
      return Math.abs(ink.y - outline.y);
    });
    expect(geometry).toBeLessThan(1);
    await expect
      .poll(() =>
        page
          .locator('.row-three .venue-heading-char')
          .last()
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    await page.screenshot({ path: `../qa/kinetic-headline-${width}.png` });
    const photo = page.locator('.venue-portrait .event-photo');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect
      .poll(() => photo.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
      .toBeLessThan(-5);
    await page
      .locator('.venue-portrait')
      .evaluate((el) =>
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - 120, behavior: 'instant' }),
      );
    const frames = await photo.evaluate(
      (el) =>
        new Promise((resolve) => {
          const samples = [];
          const start = performance.now();
          const frame = () => {
            const style = getComputedStyle(el);
            samples.push({ x: new DOMMatrix(style.transform).m41, clip: style.clipPath });
            if (performance.now() - start < 1600) requestAnimationFrame(frame);
            else resolve(samples);
          };
          requestAnimationFrame(frame);
        }),
    );
    expect(frames.some((frame) => frame.x < -1)).toBe(true);
    expect(frames.at(-1).x).toBeGreaterThan(frames[0].x);
    await expect
      .poll(() => photo.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
      .toBe(0);
    await expect(photo.locator('.venue-photo-shutter')).toHaveCount(0);
    expect(await photo.locator('img').evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(
      true,
    );
    await page.screenshot({ path: `../qa/horizontal-photo-${width}.png` });
    await page.locator('.venue-hero').scrollIntoViewIfNeeded();
    await expect
      .poll(() => photo.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
      .toBeLessThan(-1);
    await photo.scrollIntoViewIfNeeded();
    await expect
      .poll(() => photo.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
      .toBe(0);
    const detail = page.locator('.venue-detail .event-photo');
    await detail.scrollIntoViewIfNeeded();
    await expect
      .poll(() => detail.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
      .toBe(0);
    expect(await detail.locator('img').evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(
      true,
    );
    expect(
      await page
        .locator('.venue-hero-foot small')
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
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
