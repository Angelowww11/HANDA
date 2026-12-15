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
  expect(
    await page.evaluate(() => ({
      running: document.getAnimations().some((animation) => animation.playState === 'running'),
      mainTransform: getComputedStyle(document.querySelector('main')).transform,
    })),
  ).toEqual({ running: false, mainTransform: 'none' });
  expect(errors).toEqual([]);
});
