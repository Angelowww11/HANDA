import { test, expect } from './auth.fixture.mjs';

test('page text stays fully visible after the route fade finishes', async ({ page }) => {
  await page.addInitScript(() => {
    window.workspaceOpacityFrames = [];
    const sample = () => {
      const heading = document.querySelector('.page-heading');
      if (
        location.hash === '#events' &&
        heading &&
        document.documentElement.dataset.slideState !== 'running'
      )
        window.workspaceOpacityFrames.push(Number(getComputedStyle(heading).opacity));
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto('./#overview');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'My events 3', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  // The earlier queued entrance started90ms after the curtain and lasted520ms.
  await page.waitForTimeout(700);
  const frames = await page.evaluate(() => window.workspaceOpacityFrames);
  expect(frames.length).toBeGreaterThan(5);
  expect(Math.min(...frames)).toBeGreaterThan(0.98);
});

test('a system motion change finishes an in-flight route fade without losing navigation', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./#overview');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await navigation.getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-slide-state', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.locator('.motion-curtain-underlay')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await navigation.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  // Reduced motion permits the requested 150ms opacity change, with no travel.
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  expect(
    await page.evaluate(() => ({
      running: document.getAnimations().some((animation) => animation.playState === 'running'),
      mainTransform: getComputedStyle(document.querySelector('main')).transform,
    })),
  ).toEqual({ running: false, mainTransform: 'none' });
  expect(errors).toEqual([]);
});

test('featured occasions keep a visible photographic exposure during the camera handoff', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (options.pseudoElement?.includes('handa-scene')) {
        animation.pause();
        animation.currentTime = Number(options.duration) * 0.16;
      }
      return animation;
    };
  });
  await page.goto('./#overview');
  await page.getByRole('button', { name: 'Next celebration' }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.effect?.pseudoElement?.includes('handa-scene')).length,
      ),
    )
    .toBe(2);
  const frame = await page.evaluate(() => {
    const outgoing = getComputedStyle(
      document.documentElement,
      '::view-transition-old(handa-scene)',
    );
    const incoming = getComputedStyle(
      document.documentElement,
      '::view-transition-new(handa-scene)',
    );
    return {
      opacity: Number(outgoing.opacity),
      mask: incoming.clipPath,
      photograph: incoming.transform,
      copy: getComputedStyle(document.querySelector('.hero-content')).transform,
      canvas: getComputedStyle(document.querySelector('main')).transform,
    };
  });
  expect(frame.opacity).toBe(1);
  expect(frame.mask).toMatch(/^path\(/);
  expect(frame.mask).not.toBe('inset(0%)');
  expect(frame.photograph).toBe('none');
  expect(frame.copy).toBe('none');
  expect(frame.canvas).toBe('none');
  await page.screenshot({ path: '../qa/workspace-contact-print-handoff.png' });
  await page.evaluate(() =>
    document.getAnimations().forEach((animation) => {
      if (animation.effect?.pseudoElement?.includes('handa-')) animation.finish();
    }),
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.locator('.hero-photo')).not.toHaveAttribute('style', /view-transition-name/);
  await expect(page.locator('.hero h2')).toContainText('Gabrielle');
});

test('event creation opens through a circular exposure with stationary form text', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (
        ['::view-transition-new(handa-scene)', '::view-transition-new(handa-wave)'].includes(
          options.pseudoElement,
        ) &&
        document.documentElement.dataset.slideEffect === 'invitation'
      ) {
        animation.pause();
        animation.currentTime = Number(options.duration) * 0.3;
      }
      return animation;
    };
  });
  await page.goto('./#overview');
  await page.getByRole('button', { name: 'Create an event', exact: true }).click();
  await expect(page.locator('.create-event-page')).toBeVisible();
  const frame = await page.evaluate(() => ({
    mask: getComputedStyle(document.documentElement, '::view-transition-new(handa-scene)').clipPath,
    form: getComputedStyle(document.querySelector('.wizard-fields')).transform,
    main: getComputedStyle(document.querySelector('main')).transform,
  }));
  expect(frame.mask).toMatch(/^path\(/);
  await expect(page.locator('html')).toHaveAttribute('data-wave-variant', 'curtains');
  expect(frame.form).toBe('none');
  expect(frame.main).toBe('none');
  await page.screenshot({ path: '../qa/workspace-curved-handoff.png' });
  await page.evaluate(() =>
    document.getAnimations().forEach((animation) => {
      if (animation.effect?.pseudoElement?.includes('handa-')) animation.finish();
    }),
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await page.getByLabel('Event name').fill('An editable invitation');
  await expect(page.getByLabel('Event name')).toHaveValue('An editable invitation');
});
