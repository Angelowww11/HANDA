import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`the loader waits and keeps both photographs aligned at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      window.introFrames = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = animate.apply(this, args);
        if (this.classList.contains('venue-intro') && this.dataset.phase === 'handover') {
          // Sample native interpolation without depending on a RAF in a narrow time window.
          // Restore the animation within this task, before the browser paints.
          const time = animation.currentTime;
          const playing = animation.playState === 'running';
          try {
            animation.pause();
            animation.currentTime = 150;
            window.introHoldOpacity = Number(getComputedStyle(this).opacity);
          } finally {
            animation.currentTime = time;
            if (playing) animation.play();
          }
        }
        return animation;
      };
      const sample = () => {
        const intro = document.querySelector('.venue-intro');
        if (intro?.dataset.phase === 'handover') {
          const photo = document.querySelector('.venue-hero-image img');
          const overlay = document.querySelector('.venue-intro-photo img');
          const heroBox = photo?.getBoundingClientRect();
          const overlayBox = overlay?.getBoundingClientRect();
          window.introFrames.push({
            opacity: Number(getComputedStyle(intro).opacity),
            time: Number(intro.getAnimations()[0]?.currentTime ?? 0),
            ready: photo?.complete && photo.naturalWidth > 0,
            assetsReady: intro.dataset.assetsReady === 'true',
            rail: new DOMMatrix(
              getComputedStyle(intro.querySelector('.venue-intro-rail i')).transform,
            ).m11,
            alignment:
              heroBox && overlayBox
                ? Math.max(
                    Math.abs(heroBox.x - overlayBox.x),
                    Math.abs(heroBox.y - overlayBox.y),
                    Math.abs(heroBox.width - overlayBox.width),
                    Math.abs(heroBox.height - overlayBox.height),
                  )
                : Infinity,
          });
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.route('**/images/wedding-*.webp', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1700));
      await route.continue();
    });
    // Start before image loading completes so Skip cannot race the automatic exit.
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s' });
    await expect(intro).toBeVisible();
    await page.getByRole('button', { name: 'Skip introduction' }).click();
    await expect(intro).toHaveCount(0);
    expect(
      await page
        .locator('.venue-hero-image img')
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    ).toBe(true);
    const frames = await page.evaluate(() => window.introFrames);
    const blendFrames = frames.filter((frame) => frame.opacity > 0.05 && frame.opacity < 0.95);
    expect(await page.evaluate(() => window.introHoldOpacity)).toBeGreaterThan(0.98);
    expect(blendFrames.length).toBeGreaterThan(2);
    expect(frames.every((frame) => frame.ready && frame.assetsReady)).toBe(true);
    expect(frames.every((frame) => frame.rail >= 0.999)).toBe(true);
    // The hidden hero can prepare while the loader is opaque. Check actual overlap frames.
    expect(Math.max(...blendFrames.map((frame) => frame.alignment))).toBeLessThan(1);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
}

test('the introduction keeps text beside the photograph and draws its line gradually', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.lineFrames = [];
    const sample = () => {
      const line = document.querySelector('.thread-draw');
      if (line) window.lineFrames.push(parseFloat(getComputedStyle(line).strokeDashoffset));
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto('./#venue');
  const line = page.locator('.thread-draw');
  expect(await line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset))).toBe(1);
  await page.locator('.venue-detail').scrollIntoViewIfNeeded();
  await expect(page.locator('.venue-manifesto-followup')).toContainText(
    'Welcome to Alberto’s Banquet Hall.',
  );
  await expect
    .poll(() =>
      page
        .locator('.venue-manifesto-followup p')
        .first()
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.98);
  const text = await page.locator('.venue-manifesto-followup').boundingBox();
  const photo = await page.locator('.venue-detail').boundingBox();
  expect(
    Math.min(text.y + text.height, photo.y + photo.height) - Math.max(text.y, photo.y),
  ).toBeGreaterThan(150);
  await page
    .locator('.venue-heritage')
    .evaluate((el) =>
      window.scrollTo({ top: scrollY + el.getBoundingClientRect().top - 100, behavior: 'instant' }),
    );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(0.95);
  const middle = await line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));
  await page.locator('.venue-heritage').evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().bottom - innerHeight * 0.4,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(middle);
  const frames = await page.evaluate(() => window.lineFrames);
  expect(frames.filter((value) => value > 0.05 && value < 0.95).length).toBeGreaterThan(5);
  expect(Math.max(...frames.slice(1).map((value, i) => Math.abs(value - frames[i])))).toBeLessThan(
    0.3,
  );
  // Reversing the scroll reverses the existing path instead of replaying a timer.
  await page
    .locator('.venue-heritage')
    .evaluate((el) =>
      scrollTo({
        top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.9,
        behavior: 'instant',
      }),
    );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeGreaterThan(0.98);
  await page
    .locator('.venue-heritage')
    .evaluate((el) =>
      scrollTo({
        top: scrollY + el.getBoundingClientRect().bottom - innerHeight * 0.4,
        behavior: 'instant',
      }),
    );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(0.01);
});

test('desktop navigation opens on hover, retracts, and remains available from the keyboard', async ({
  page,
}) => {
  await page.goto('./#venue');
  const reveal = page.getByRole('button', { name: 'Show website navigation' });
  const nav = page.locator('.venue-desktop-nav');
  await expect(page.locator('.venue-reading-progress')).toHaveCount(0);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-theme', 'paper');
  await expect(nav).toHaveAttribute('inert', '');
  // Moving within the header must work without another entry into its outer boundary.
  await page.mouse.move(700, 30);
  await reveal.focus();
  await page.keyboard.press('Escape');
  await expect(nav).toHaveAttribute('inert', '');
  await page.keyboard.press('Tab');
  await reveal.hover();
  await expect(nav).not.toHaveAttribute('inert', '');
  await expect
    .poll(() => nav.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0.98);
  await page.mouse.move(700, 400);
  await expect(nav).toHaveAttribute('inert', '');
  await expect
    .poll(() => nav.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeLessThan(0.02);
  await reveal.focus();
  await expect(nav).not.toHaveAttribute('inert', '');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'The venue' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(reveal).toBeFocused();
  await expect(nav).toHaveAttribute('inert', '');
});

test('desktop Menu clicks open and close the photographic navigation', async ({ page }) => {
  await page.goto('./#venue');
  const button = page.getByRole('button', { name: 'Show website navigation' });
  const menu = page.locator('#venue-mobile-nav');
  await button.click();
  await expect(menu).toHaveClass(/is-open/);
  await expect(menu.getByRole('link', { name: /The venue/ })).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await button.click();
  await expect(menu).not.toHaveClass(/is-open/);
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  await button.click();
  await menu.getByRole('link', { name: /Contact/ }).click();
  await expect(menu).not.toHaveClass(/is-open/);
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#venue-contact-title')).toBeInViewport();
});

test('the loader restores a continuous drawn line before the photographic handover', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.inkFrames = [];
    const sample = () => {
      const ink = document.querySelector('.intro-thread-ink');
      if (ink)
        window.inkFrames.push({
          offset: parseFloat(getComputedStyle(ink).strokeDashoffset),
          phase: ink.closest('.venue-intro').dataset.phase,
        });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.venue-intro-leaf')).toHaveCount(2);
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  const frames = await page.evaluate(() => window.inkFrames);
  expect(
    frames.filter((frame) => frame.offset > 0.05 && frame.offset < 0.95).length,
  ).toBeGreaterThan(5);
  expect(
    frames.filter((frame) => frame.phase === 'handover').every((frame) => frame.offset < 0.001),
  ).toBe(true);
});

test('the experience text moves with scroll and card photographs respond without moving captions', async ({
  page,
}) => {
  await page.goto('./#venue');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./#experience');
  await expect
    .poll(() =>
      page
        .locator('.venue-experience-stage')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
  const ink = page.locator('.venue-experience-word--one .experience-word-ink');
  await expect
    .poll(() =>
      page
        .locator('.venue-experience-list a')
        .evaluateAll((links) => links.every((el) => Number(getComputedStyle(el).opacity) > 0.98)),
    )
    .toBe(true);
  const before = await ink.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  await page.mouse.wheel(0, 220);
  await expect
    .poll(() => ink.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
    .toBeGreaterThan(before + 4);
  await page.goto('./#gallery');
  const card = page.locator('.venue-journal-grid > button').first();
  await card.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      card.locator('.venue-journal-frame').evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.98);
  const box = await card.boundingBox();
  const caption = await card.locator('.venue-journal-label').boundingBox();
  await page.mouse.move(box.x + 12, box.y + 70);
  await expect
    .poll(() =>
      card
        .locator('.event-photo')
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
    )
    .toBeLessThan(-1);
  await page.mouse.move(box.x + box.width - 12, box.y + 70);
  await expect
    .poll(() =>
      card
        .locator('.event-photo')
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
    )
    .toBeGreaterThan(1);
  const after = await card.locator('.venue-journal-label').boundingBox();
  expect(after.y).toBeCloseTo(caption.y, 0);
});

test('the mobile menu uses a separate masked entrance and animated close control', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#experience');
  const button = page.getByRole('button', { name: 'Open website menu' });
  const before = await button
    .locator('span')
    .first()
    .evaluate((el) => getComputedStyle(el).transform);
  await button.click();
  const close = page.getByRole('button', { name: 'Close website menu' });
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await expect
    .poll(() =>
      close
        .locator('span')
        .first()
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .not.toBe(before);
  const menu = page.locator('#venue-mobile-nav');
  await expect(menu.getByRole('link', { name: /The venue/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('inert', '');
  await expect(menu).not.toBeVisible();
});
