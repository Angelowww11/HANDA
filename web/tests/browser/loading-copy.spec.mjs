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

test('the loading copy starts masked and arrives through an actual animated entrance', async ({
  page,
}) => {
  let releaseImages;
  const heldImages = new Promise((resolve) => {
    releaseImages = resolve;
  });
  await page.route('**/images/wedding-*.webp', async (route) => {
    await heldImages;
    await route.continue();
  });
  await page.addInitScript(() => {
    window.loadingCopyFrames = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const letter = this.classList.contains('intro-letter');
      const before = letter ? Number(getComputedStyle(this).opacity) : undefined;
      const animation = animate.call(this, frames, options);
      if (letter) {
        animation.pause();
        animation.currentTime = 0;
        window.loadingCopyFrames.push({
          before,
          duringDelay: Number(getComputedStyle(this).opacity),
        });
      }
      return animation;
    };
  });
  try {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s' });
    await expect(intro).toBeVisible();
    await expect(intro.locator('.intro-letter')).toHaveCount(33);
    await expect
      .poll(() => page.evaluate(() => window.loadingCopyFrames.length))
      .toBeGreaterThanOrEqual(33);
    expect(
      await page.evaluate(() =>
        window.loadingCopyFrames.every((frame) => frame.before === 0 && frame.duringDelay === 0),
      ),
    ).toBe(true);
    const samples = await intro
      .locator('.intro-letter')
      .first()
      .evaluate((el) => {
        const animation = el.getAnimations()[0];
        const delay = animation.effect.getTiming().delay;
        return [0, delay / 2, delay + 500, delay + 1300].map((time) => {
          animation.currentTime = time;
          return {
            opacity: Number(getComputedStyle(el).opacity),
            y: new DOMMatrix(getComputedStyle(el).transform).m42,
          };
        });
      });
    expect(samples[0].opacity).toBe(0);
    expect(samples[1].opacity).toBe(0);
    expect(samples[2].opacity).toBeGreaterThan(0.3);
    expect(samples[2].opacity).toBeLessThan(1);
    expect(samples[2].y).not.toBe(0);
    expect(samples[3].opacity).toBe(1);
    expect(samples[3].y).toBe(0);
    await page.screenshot({ path: '../qa/loading-copy-masked.png' });
    releaseImages();
    await page.getByRole('button', { name: 'Skip introduction' }).click();
    await expect(intro).toHaveCount(0);
  } finally {
    releaseImages();
  }
});
