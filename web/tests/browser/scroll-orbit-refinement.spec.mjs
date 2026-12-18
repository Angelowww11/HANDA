import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`scroll turns the larger orbit in both directions while photographs stay upright at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#gallery');
    const stage = page.locator('.constellation-stage');
    await expect(page.locator('.photo-constellation')).toHaveAttribute('data-orbit-active', '');
    // Hold the time-based orbit to isolate the customer's scroll input.
    await stage.evaluate((el) =>
      el
        .querySelectorAll('.constellation-card, .orbit-square')
        .forEach((node) => node.getAnimations().forEach((animation) => animation.pause())),
    );
    const align = (top) =>
      stage.evaluate(
        (el, target) =>
          scrollTo({ top: scrollY + el.getBoundingClientRect().top - target, behavior: 'instant' }),
        top,
      );
    const angle = () =>
      stage.evaluate(
        (el) => parseFloat(getComputedStyle(el).getPropertyValue('--orbit-scroll')) || 0,
      );
    await align(450);
    await expect.poll(angle).toBeLessThan(30);
    await page.waitForTimeout(450);
    const start = await angle();
    const first = await page.locator('.constellation-card').first().boundingBox();
    await align(50);
    await expect.poll(angle).toBeGreaterThan(start + 20);
    await page.waitForTimeout(450);
    const last = await page.locator('.constellation-card').first().boundingBox();
    const startCentreX = first.x + first.width / 2;
    expect(Math.abs(last.x + last.width / 2 - startCentreX)).toBeGreaterThan(12);
    await align(450);
    await expect.poll(angle).toBeCloseTo(start, 0);
    const pose = await page
      .locator('.constellation-card')
      .first()
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).b);
    expect(Math.abs(pose)).toBeLessThan(0.001);
    const size = await stage.boundingBox();
    if (width === 1440) {
      expect(size.width).toBeLessThan(700);
      expect(first.width).toBeGreaterThan(150);
    } else expect(first.width).toBeGreaterThan(60);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.constellation-card').first()).toHaveCSS('animation-name', 'none');
    const still = await angle();
    await align(50);
    await page.waitForTimeout(150);
    expect(await angle()).toBe(still);
  });
}

test('the YOUR WAY entrance stays visible during arrival and replays after leaving', async ({
  page,
}) => {
  await page.goto('./#experience');
  const scene = page.locator('.venue-experience');
  const position = (top) =>
    scene.evaluate(
      (el, target) =>
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - target, behavior: 'instant' }),
      top,
    );
  const progress = () => scene.evaluate((el) => Number(el.dataset.experienceReveal));
  const printedWord = scene.locator('.experience-letter-window > span').first();
  const rise = () =>
    printedWord.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
  await expect.poll(progress).toBe(1);
  await expect.poll(rise).toBeLessThan(0.1);
  await position(1200);
  await expect.poll(progress).toBe(0);
  await expect.poll(rise).toBeGreaterThan(30);
  await position(100);
  await expect
    .poll(async () => {
      const value = await progress();
      return value > 0.01 && value < 0.9;
    })
    .toBe(true);
  await expect.poll(progress).toBe(1);
  await expect.poll(rise).toBeLessThan(0.1);
  await position(-1500);
  await expect.poll(progress).toBe(0);
  await expect.poll(rise).toBeGreaterThan(30);
  await position(100);
  await expect
    .poll(async () => {
      const value = await progress();
      return value > 0.01 && value < 0.9;
    })
    .toBe(true);
  await expect.poll(progress).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(scene.locator('.experience-caption-ink').first()).toHaveCSS('transform', 'none');
});
