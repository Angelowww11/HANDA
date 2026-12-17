import { test, expect } from './auth.fixture.mjs';

test('page waves move independently of the fixed workspace and clean up after navigation', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'My events 3', exact: true }).click();
  const wave = page.locator('body > .handa-page-wave');
  await expect(wave).toHaveCount(1);
  await expect(wave).toHaveAttribute('data-variant', 'gallery');
  expect(await wave.locator('svg').first().evaluate(el => getComputedStyle(el).transform)).not.toBe('none');
  await expect(page.locator('#main-content')).toHaveCSS('transform', 'none');
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(wave).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
});

test('reduced motion immediately releases an active page wave', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.locator('.handa-page-wave')).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.handa-page-wave')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
});
