import { test, expect } from '@playwright/test';

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`the original logo keeps its position through startup at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    let release;
    const heldModule = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/assets/index-*.js', async (route) => {
      await heldModule;
      await route.continue();
    });
    await page.route('**/assets/index-*.css', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    try {
      await page.goto('./', { waitUntil: 'commit' });
      const bootLogo = page.locator('.site-boot img');
      await expect(bootLogo).toBeVisible();
      const before = await bootLogo.boundingBox();
      release();
      const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s' });
      await expect(intro).toBeVisible();
      const logo = intro.locator('.venue-intro-center > img');
      const after = await logo.boundingBox();
      for (const key of ['x', 'y', 'width', 'height']) {
        expect(Math.abs(after[key] - before[key])).toBeLessThan(1);
      }
      expect(await logo.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
      await page.getByRole('button', { name: 'Skip introduction' }).click();
      await expect(intro).toHaveCount(0);
      await expect(page.locator('.motion-control')).toHaveCount(0);
    } finally {
      release();
    }
  });
}

test('the plain thread draws with scroll and remains still outside its scene', async ({ page }) => {
  await page.goto('./#venue');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('[data-section="venue"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  const heritage = page.locator('.venue-heritage'),
    line = page.locator('.celebration-thread .thread-draw');
  await heritage.evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.9,
      behavior: 'instant',
    }),
  );
  const path = await line.getAttribute('d'),
    before = await line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));
  await page.evaluate(() => scrollBy({ top: 200, behavior: 'instant' }));
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(before);
  expect(await line.getAttribute('d')).toBe(path);
  await page.evaluate(() => (location.hash = 'home'));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  const outside = await line.getAttribute('d');
  await page.waitForTimeout(250);
  expect(await line.getAttribute('d')).toBe(outside);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', '');
  expect(await line.getAttribute('d')).toBe(path);
});

test('rapid experience changes retain the current photograph blend and bounded layers', async ({
  page,
}) => {
  await page.goto('./#experience');
  const links = page.locator('.venue-experience-list > a');
  await expect(links.first()).toBeVisible();
  await page.evaluate(() => {
    window.experienceFrames = [];
    window.stopExperienceFrames = false;
    let previous = performance.now();
    const sample = (now) => {
      window.experienceFrames.push({
        delta: now - previous,
        opacity: [...document.querySelectorAll('[data-experience-layer]')].map((el) =>
          Number(getComputedStyle(el).opacity),
        ),
        backing: Number(
          getComputedStyle(document.querySelector('.venue-experience-backing')).opacity,
        ),
      });
      previous = now;
      if (!window.stopExperienceFrames) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  for (const index of [1, 2, 0, 2, 1, 0, 1, 2]) {
    await links.nth(index).hover();
    await page.waitForTimeout(80);
  }
  await expect
    .poll(() =>
      page
        .locator('[data-experience-layer="Corporate"]')
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.99);
  const frames = await page.evaluate(() => {
    window.stopExperienceFrames = true;
    return window.experienceFrames;
  });
  expect(frames.every((frame) => frame.backing === 1)).toBe(true);
  const consecutive = frames.slice(1).filter((frame) => frame.delta < 50);
  expect(consecutive.length).toBeGreaterThan(10);
  for (let index = 1; index < frames.length; index++) {
    if (frames[index].delta >= 50) continue;
    expect(
      Math.max(
        ...frames[index].opacity.map((value, layer) =>
          Math.abs(value - frames[index - 1].opacity[layer]),
        ),
      ),
    ).toBeLessThan(0.3);
  }
  await expect(page.locator('.venue-experience-images > div')).toHaveCount(4);
  expect(
    await page
      .locator('[data-experience-layer]')
      .evaluateAll((layers) =>
        layers.every((el) =>
          ['none', 'inset(0px)', 'inset(0%)'].includes(getComputedStyle(el).clipPath),
        ),
      ),
  ).toBe(true);
});
