import { test, expect } from '@playwright/test';

for (const width of [1440, 768, 390]) {
  test(`the photographic hero, occasion cards, and gallery work at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.goto('./');
    await expect(page.getByRole('dialog', { name: 'Welcome to Alberto’s' })).toBeVisible();
    await expect(page.locator('.intro-chair,.intro-plate,.venue-intro-leaf')).toHaveCount(0);
    await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 7000 });
    await expect(page.locator('#site-stage')).not.toHaveAttribute('inert');
    await expect(page.locator('.venue-hero-parallax')).toHaveCSS('clip-path', 'none');
    await expect(page.locator('h1')).toContainText('A PLACE TO');
    await page.screenshot({
      path: `${process.env.HANDA_CAPTURE_STAGE ? '../design/dec17' : '../qa'}/stage4-home-${width}.png`,
    });
    await page.locator('.venue-gallery-stage').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1100);
    await expect(page.locator('.venue-slide')).toHaveCount(4);
    await expect(page.locator('.venue-slide').nth(1)).toContainText('DEBUTS');
    await page.screenshot({
      path: `${process.env.HANDA_CAPTURE_STAGE ? '../design/dec17' : '../qa'}/stage4-occasions-${width}.png`,
    });
    await page.locator('.venue-journal-viewport').scrollIntoViewIfNeeded();
    if (width < 1024) {
    await page.getByRole('button', { name: 'Next gallery photograph' }).click();
    await expect(page.locator('.gallery-strip-controls>span').first()).toHaveText('02 / 04');
    await page.getByRole('button', { name: 'Next gallery photograph' }).click();
    await page.getByRole('button', { name: 'Next gallery photograph' }).click();
    await expect(page.locator('.gallery-strip-controls>span').first()).toHaveText('04 / 04');
    await expect(page.getByRole('button', { name: 'Next gallery photograph' })).toBeDisabled();
    await page.getByRole('button', { name: 'Previous gallery photograph' }).click();
    await expect(page.locator('.gallery-strip-controls>span').first()).toHaveText('03 / 04');
    await page.locator('.venue-journal-viewport').press('Home');
    await expect(page.locator('.gallery-strip-controls>span').first()).toHaveText('01 / 04');
    } else {
      await expect(page.locator('.gallery-strip-controls')).toBeHidden();
      const cards = await page.locator('.venue-journal-grid > button').evaluateAll(nodes => nodes.map(node => {
        const r = node.getBoundingClientRect();
        return {left:r.left, right:r.right, width:r.width};
      }));
      expect(cards).toHaveLength(4);
      expect(cards[0].left).toBeGreaterThanOrEqual(0);
      expect(cards[3].right).toBeLessThanOrEqual(width);
      expect(Math.max(...cards.map(c=>c.width))-Math.min(...cards.map(c=>c.width))).toBeLessThan(1);
    }
    await page.getByRole('button', { name: 'View weddings inspiration' }).click();
    await expect(page.locator('.venue-lightbox')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.venue-lightbox h2')).toHaveText('Debuts');
    await page.keyboard.press('Escape');
    await expect(page.locator('.venue-lightbox')).not.toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    expect(errors).toEqual([]);
  });
}

test('the asset loader has a bounded lifetime and replays on a fresh homepage', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.loaderLife = {};
    const observer = new MutationObserver(() => {
      const host = document.querySelector('.venue-intro');
      if (host && !window.loaderLife.start) window.loaderLife.start = performance.now();
      if (!host && window.loaderLife.start && !window.loaderLife.end)
        window.loaderLife.end = performance.now();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto('./');
  await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 7000 });
  const duration = await page.evaluate(() => window.loaderLife.end - window.loaderLife.start);
  expect(duration).toBeGreaterThanOrEqual(2300);
  expect(duration).toBeLessThan(6500);
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto’s' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.venue-intro')).toHaveCount(0);
});

test('failed hero assets release the page and reduced motion has no public travel', async ({
  page,
}) => {
  await page.route('**/images/wedding-*.webp', (route) => route.abort());
  await page.goto('./');
  await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 7000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  await expect(page.locator('.lenis')).toHaveCount(0);
  await expect(page.locator('.setting-process')).not.toHaveClass(/has-process-pin/);
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((animation) => animation.playState === 'running').length,
    ),
  ).toBe(0);
});

test('the existing YOUR / WAY scene keeps one visible photograph and settled labels', async ({
  page,
}) => {
  await page.goto('./#experience');
  const scene = page.locator('.venue-experience');
  await scene.getByRole('link', { name: 'SETTING', exact: true }).focus();
  await expect(scene.getByRole('link', { name: 'SETTING', exact: true })).toHaveClass(/is-current/);
  await expect(scene.locator('.venue-experience-backing')).toHaveCSS('opacity', '1');
  await expect(scene.locator('[data-experience-layer="Debut"]')).toHaveCSS('opacity', '1');
  await page.waitForTimeout(1300);
  expect(
    await scene
      .locator('.experience-caption-ink')
      .evaluateAll((letters) =>
        letters.every(
          (letter) => Math.abs(new DOMMatrix(getComputedStyle(letter).transform).m42) < 1,
        ),
      ),
  ).toBe(true);
  await expect(scene.getByRole('link', { name: 'BEGIN YOUR EVENT' })).toBeVisible();
});

test('the loader keeps its letters inside their masks without dining motifs', async ({ page }) => {
  await page.goto('./');
  await page.locator('.venue-intro').waitFor();
  await page.waitForTimeout(600);
  const copy = await page
    .locator('.intro-letter')
    .first()
    .evaluate((letter) => {
      const box = letter.getBoundingClientRect(),
        mask = letter.parentElement.parentElement.getBoundingClientRect();
      return {
        visible: Math.min(box.bottom, mask.bottom) - Math.max(box.top, mask.top),
        height: box.height,
      };
    });
  expect(copy.visible).toBeGreaterThan(0);
  await expect(page.locator('.intro-chair,.intro-plate,.venue-intro-leaf')).toHaveCount(0);
});
