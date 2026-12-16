import { test, expect } from '@playwright/test';

const demo = async (page) =>
  page.addInitScript(() => {
    sessionStorage.setItem(
      'handa.demo-session.v1',
      JSON.stringify({ name: 'Motion QA', mode: 'demo', expiresAt: Date.now() + 3600000 }),
    );
  });

test('the homepage entrance replays on a fresh document and stays complete during navigation', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('handa.intro-seen', 'true'));
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s' });
  await expect(intro).toBeVisible();
  expect(await intro.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(20, 24, 21)',
  );
  await expect(page.locator('#site-stage')).toHaveAttribute('inert', '');
  await expect
    .poll(() =>
      page
        .locator('.venue-intro-rail > i')
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11),
    )
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(intro).toHaveCount(0);
  await expect(page.locator('#site-stage')).not.toHaveAttribute('inert', '');
  await page.getByRole('link', { name: /explore the venue/i }).click();
  await expect(page).toHaveURL(/#venue$/);
  await expect(intro).toHaveCount(0);
  await page.evaluate(() => {
    location.hash = 'home';
  });
  await expect(page).toHaveURL(/#home$/);
  await expect(intro).toHaveCount(0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(intro).toBeVisible();
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(intro).toHaveCount(0);
});

test('15-year counter, drawn thread, color changes, and idle motion work together', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('handa.reduce-motion', 'true'));
  await page.goto('./#venue');
  await expect(page.locator('html')).not.toHaveAttribute('data-reduced-motion', '');
  await expect(
    page.getByRole('button', {
      name: /Pause animations|Resume animations|Reduce motion|Reduced motion on/,
    }),
  ).toHaveCount(0);
  const count = page.locator('[data-years-count]');
  await expect(count).toHaveText('0');
  const section = page.locator('.venue-heritage');
  const before = await page
    .locator('.venue-paper-surface')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  await count.scrollIntoViewIfNeeded();
  await expect.poll(async () => Number(await count.textContent())).toBeGreaterThan(0);
  expect(Number(await count.textContent())).toBeLessThan(15);
  await expect(count).toHaveText('15');
  await section.evaluate((el) =>
    window.scrollTo(0, scrollY + el.getBoundingClientRect().top + 150),
  );
  await expect
    .poll(() =>
      page.locator('.venue-paper-surface').evaluate((el) => getComputedStyle(el).backgroundColor),
    )
    .not.toBe(before);
  await expect
    .poll(() =>
      page
        .locator('.thread-draw')
        .evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
    )
    .toBeLessThan(0.8);
  const offset = await page
    .locator('.thread-traveller')
    .evaluate((el) => getComputedStyle(el).strokeDashoffset);
  await expect
    .poll(() =>
      page.locator('.thread-traveller').evaluate((el) => getComputedStyle(el).strokeDashoffset),
    )
    .not.toBe(offset);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', '');
  await expect
    .poll(() =>
      page.evaluate(() =>
        document
          .getAnimations()
          .some((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity),
      ),
    )
    .toBe(false);
  await expect(count).toHaveText('15');
  await page.reload();
  await expect(
    page.getByRole('button', {
      name: /Pause animations|Resume animations|Reduce motion|Reduced motion on/,
    }),
  ).toHaveCount(0);
  await expect(page.locator('.pin-spacer')).toHaveCount(0);
});

test('mobile experience stays centered, visible, and animated after a resize', async ({ page }) => {
  await page.goto('./#experience');
  await page.setViewportSize({ width: 390, height: 844 });
  const section = page.locator('.venue-experience');
  await section.evaluate((el) => window.scrollTo(0, scrollY + el.getBoundingClientRect().top));
  await expect
    .poll(() =>
      page.locator('.venue-experience-list').evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.98);
  for (const selector of [
    '.venue-experience-word--one',
    '.venue-experience-list',
    '.venue-experience-word--two',
    '.venue-experience-action',
  ]) {
    await expect
      .poll(async () => {
        const box = await page.locator(selector).boundingBox();
        const width = await page.evaluate(() => document.documentElement.clientWidth);
        return Math.abs(box.x + box.width / 2 - width / 2);
      })
      .toBeLessThan(3);
    const box = await page.locator(selector).boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(3);
    expect(box.y).toBeGreaterThan(79);
    expect(box.y + box.height).toBeLessThan(820);
  }
  await expect
    .poll(() =>
      page
        .locator('.venue-experience-list a')
        .evaluateAll((links) => links.every((el) => Number(getComputedStyle(el).opacity) > 0.95)),
    )
    .toBe(true);
  const selected = await page.locator('.venue-experience-list .is-current').textContent();
  await expect
    .poll(() => page.locator('.venue-experience-list .is-current').textContent(), { timeout: 7000 })
    .not.toBe(selected);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: '../qa/motion-mobile-experience.png' });
});

for (const width of [390, 768, 1440]) {
  test(`experience deep link shows every link without extra scrolling at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#experience');
    await expect
      .poll(() =>
        page
          .locator('.venue-experience-stage')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(5);
    await expect
      .poll(() =>
        page
          .locator('.venue-experience-list a')
          .evaluateAll((links) => links.every((el) => Number(getComputedStyle(el).opacity) > 0.98)),
      )
      .toBe(true);
    const links = await page.locator('.venue-experience-list a').all();
    for (const link of links) {
      const box = await link.boundingBox();
      expect(box.y).toBeGreaterThan(80);
      expect(box.y + box.height).toBeLessThan(844);
    }
    const position = await page.evaluate(() => scrollY);
    await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBeCloseTo(position, 0);
    expect(position).toBeGreaterThan(0);
  });
}

test('rotating a phone preserves the experience scene and its controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#experience');
  await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
  await expect
    .poll(() =>
      page
        .locator('.venue-experience-list a')
        .evaluateAll((links) => links.every((el) => Number(getComputedStyle(el).opacity) > 0.98)),
    )
    .toBe(true);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(() =>
      page
        .locator('.venue-experience-stage')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
  const links = await page.locator('.venue-experience-list a').all();
  for (const link of links) {
    const box = await link.boundingBox();
    expect(box.y).toBeGreaterThan(82);
    expect(box.y + box.height).toBeLessThan(390);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page
        .locator('.venue-experience-stage')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
});

test('missing fields show specific guidance, focus, and scroll into view on a phone', async ({
  page,
}) => {
  await demo(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#create');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  const name = page.getByLabel('Event name', { exact: true });
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('.field-error')).toHaveText('Enter the event name.');
  await expect
    .poll(() =>
      name.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.top > 90 && r.bottom < innerHeight - 100;
      }),
    )
    .toBe(true);
  await page.screenshot({ path: '../qa/motion-mobile-field-error.png' });
  await name.fill('An anniversary celebration');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await expect(page.getByLabel('Event date')).toBeFocused();
  await expect(page.locator('.field-error')).toHaveText('Enter the event date.');
  await page.getByLabel('Event date').fill('2027-06-12');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await page.getByRole('button', { name: 'Continue to venue' }).click();
  await expect(page.getByLabel('Exact colors or motif')).toBeFocused();
  await page.getByLabel('Exact colors or motif').fill('Sage and ivory');
  await page.getByRole('button', { name: 'Continue to venue' }).click();
  await page.getByRole('button', { name: 'Continue to inspiration' }).click();
  await page.getByRole('button', { name: 'Continue to contact' }).click();
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.getByLabel('Contact name', { exact: true })).toBeFocused();
  await page.getByLabel('Contact name', { exact: true }).fill('Sample guest');
  await page
    .getByLabel(
      'I understand that this prototype saves my event and contact details in this browser only.',
    )
    .check();
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.getByLabel('Email address', { exact: true })).toBeFocused();
  await expect(page.locator('.field-error')).toHaveText('Enter an email address or phone number.');
  await page.getByLabel('Phone number', { exact: true }).fill('09123456789');
  await expect(page.locator('.field-error')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.getByRole('heading', { name: 'A little look before we begin.' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Alberto’s website' }).click();
  await expect(page.locator('.venue-site')).toBeVisible();
  await expect(page).toHaveURL(/#home$/);
});

test('sign-in opens with separate photograph and paper exposures over the complete outgoing scene', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.curtainFrames = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (options.pseudoElement?.includes('handa-')) {
        window.curtainFrames.push({
          color: getComputedStyle(document.body).backgroundColor,
          frames,
          pseudo: options.pseudoElement,
        });
        animation.pause();
        animation.currentTime = Number(options.duration) * 0.35;
      }
      return animation;
    };
  });
  await page.goto('./#venue');
  await page.getByRole('button', { name: 'Show website navigation' }).hover();
  await page.locator('.venue-desktop-nav').getByRole('link', { name: 'Sign in' }).click();
  await expect(page.locator('.venue-auth')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.curtainFrames.length)).toBe(5);
  const frames = await page.evaluate(() => window.curtainFrames);
  expect(frames.every((frame) => frame.color === 'rgb(233, 229, 220)')).toBe(true);
  expect(frames[0].frames.every((frame) => frame.opacity === 1)).toBe(true);
  const rendered = await page.evaluate(() => {
    const old = getComputedStyle(document.documentElement, '::view-transition-old(handa-scene)');
    const photo = getComputedStyle(
      document.documentElement,
      '::view-transition-new(handa-auth-photograph)',
    );
    const paper = getComputedStyle(
      document.documentElement,
      '::view-transition-new(handa-auth-paper)',
    );
    return {
      oldOpacity: old.opacity,
      photoMask: photo.clipPath,
      photoTransform: photo.transform,
      paperMask: paper.clipPath,
      liveText: getComputedStyle(document.querySelector('.venue-auth-panel')).transform,
    };
  });
  expect(rendered.oldOpacity).toBe('1');
  expect(rendered.photoMask).toMatch(/^inset\(/);
  expect(rendered.photoMask).not.toBe('inset(0%)');
  expect(rendered.photoTransform).not.toBe('none');
  expect(rendered.paperMask).toContain('round');
  expect(rendered.liveText).toBe('none');
  await page.screenshot({ path: '../qa/workspace-signin-exposure.png' });
  await page.evaluate(() =>
    document.getAnimations().forEach((animation) => {
      if (animation.effect?.pseudoElement?.includes('handa-')) animation.finish();
    }),
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.getByRole('button', { name: 'Continue with demo account' })).toBeVisible();
  await expect(page.locator('.venue-auth-image')).not.toHaveAttribute(
    'style',
    /view-transition-name/,
  );
});
