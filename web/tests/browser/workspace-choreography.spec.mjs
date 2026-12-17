import { test, expect } from './auth.fixture.mjs';

test('the short studio exit completes its heading animation within the incoming phase', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.exitHeadingDurations = [];
    document.addEventListener('handa:motion-enter', () => {
      if (location.hash !== '#events') return;
      requestAnimationFrame(() => {
        const heading = document.querySelector('.page-heading');
        if (heading)
          window.exitHeadingDurations.push(
            parseFloat(getComputedStyle(heading).animationDuration) * 1000,
          );
      });
    });
  });
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'My events 3', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  const durations = await page.evaluate(() => window.exitHeadingDurations);
  expect(durations).toHaveLength(1);
  expect(durations[0]).toBeGreaterThan(0);
  expect(durations[0]).toBeLessThanOrEqual(126);
  await expect(page.locator('.page-heading')).toHaveCSS('opacity', '1');
  await expect(page.locator('#main-content')).not.toHaveAttribute(
    'style',
    /motion-heading-duration/,
  );
});

test('lazy workspace entry keeps the fixed interface attached to the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
    window.workspaceEntryFrames = [];
    document.addEventListener('handa:motion-enter', () => {
      if (location.hash !== '#studio') return;
      const sample = () => {
        const moved = [];
        let element =
          document.querySelector('.app-shell') ?? document.querySelector('.site-loading');
        while (element) {
          if (getComputedStyle(element).transform !== 'none')
            moved.push(element.id || element.className);
          element = element.parentElement;
        }
        window.workspaceEntryFrames.push(moved);
        if (document.documentElement.dataset.slideState === 'running')
          requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
  });
  await page.goto('./#venue');
  await page.evaluate(() => {
    location.hash = '#studio';
  });
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  const frames = await page.evaluate(() => window.workspaceEntryFrames);
  expect(frames.length).toBeGreaterThan(2);
  expect(frames.flat()).toEqual([]);
  await page.getByRole('button', { name: 'Tools', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Floor plan tools' });
  await expect(sheet).toBeVisible();
  expect(
    await sheet.evaluate((e) => Math.abs(e.getBoundingClientRect().bottom - innerHeight)),
  ).toBeLessThan(2);
});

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

test('featured occasions retain their photograph during selection', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('button', { name: 'Next celebration', exact: true }).click();
  await expect(page.locator('.hero h2')).toContainText('Gabrielle');
  await expect
    .poll(() =>
      page.locator('.hero-photo img').evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await expect(page.locator('.handa-shockwave-ink')).toHaveCount(0);
});
test('event creation opens without a cover and keeps the form editable', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('button', { name: 'Create an event', exact: true }).click();
  await expect(page.locator('.create-event-page')).toBeVisible();
  await page.getByLabel('Event name', { exact: true }).fill('An editable invitation');
  await expect(page.getByLabel('Event name', { exact: true })).toHaveValue(
    'An editable invitation',
  );
  await expect(page.locator('.handa-shockwave-ink,.handa-shockwave-frame')).toHaveCount(0);
});
