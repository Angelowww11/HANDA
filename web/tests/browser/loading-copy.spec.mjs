import { test, expect } from '@playwright/test';

test('the initial document keeps only the logo and rail before the loading text entrance', async ({
  page,
}) => {
  let releaseModule;
  const heldModule = new Promise((resolve) => {
    releaseModule = resolve;
  });
  await page.route(/\/(?:src\/main\.jsx|assets\/index-[^/]+\.js)(?:\?.*)?$/, async (route) => {
    await heldModule;
    await route.continue();
  });
  try {
    await page.goto('./', { waitUntil: 'commit' });
    const boot = page.locator('.site-boot');
    await expect(boot).toBeVisible();
    await expect(boot.locator('img')).toBeVisible();
    expect((await boot.innerText()).trim()).toBe('');
    await page.screenshot({ path: '../qa/loading-boot-before-copy.png' });
    releaseModule();
    const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s' });
    await expect(intro).toBeVisible();
    await expect(boot).toHaveCount(0);
    await page.getByRole('button', { name: 'Skip introduction' }).click();
    await expect(intro).toHaveCount(0);
  } finally {
    releaseModule();
  }
});

test('the loading copy starts masked and rises through visible animation frames', async ({
  page,
}) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/images/wedding-*.webp', async (route) => {
    await held;
    await route.continue();
  });
  await page.addInitScript(() => {
    window.loadingCopyFrames = [];
    const sample = () => {
      const letter = document.querySelector('.intro-letter');
      if (letter)
        window.loadingCopyFrames.push({
          opacity: Number(getComputedStyle(letter).opacity),
          y: new DOMMatrix(getComputedStyle(letter).transform).m42,
        });
      if (window.loadingCopyFrames.length < 150) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  try {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s', exact: true });
    await expect(intro.locator('.intro-letter')).toHaveCount(33);
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.loadingCopyFrames.some(
            (frame) => frame.opacity > 0 && frame.opacity < 0.99 && Math.abs(frame.y) > 0,
          ),
        ),
      )
      .toBe(true);
    await expect
      .poll(() =>
        intro
          .locator('.intro-letter')
          .first()
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    const frames = await page.evaluate(() => window.loadingCopyFrames);
    expect(frames.some((frame) => frame.opacity === 0 && Math.abs(frame.y) > 0)).toBe(true);
    expect(frames.some((frame) => frame.opacity === 1 && Math.abs(frame.y) < 0.1)).toBe(true);
    release();
    await page.getByRole('button', { name: 'Skip introduction', exact: true }).click();
    await expect(intro).toHaveCount(0);
  } finally {
    release();
  }
});
