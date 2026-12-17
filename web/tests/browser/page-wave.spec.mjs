import { test, expect } from './auth.fixture.mjs';

test('page waves move independently of the fixed workspace and clean up after navigation', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'My events 3', exact: true }).click();
  const wave = page.locator('body > .handa-page-wave');
  await expect(wave).toHaveCount(1);
  await expect(wave).toHaveAttribute('data-variant', 'gallery');
  await wave.evaluate(el => el.getAnimations({subtree:true}).forEach(a => { a.pause(); a.currentTime=140; }));
  await page.screenshot({ path: '../design/expressive-motion/planner-wave-mid.png' });
  await wave.evaluate(el => el.getAnimations({subtree:true}).forEach(a => a.play()));
  expect(await wave.locator('svg').first().evaluate(el => getComputedStyle(el).transform)).not.toBe('none');
  await expect(page.locator('#main-content')).toHaveCSS('transform', 'none');
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(wave).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
});

for (const width of [1440, 390]) test(`brief steps use a local wave without illustrated hall objects at ${width}px`, async ({ page }) => {
  await page.setViewportSize({width, height:1000});
  await page.goto('./#create');
  await expect(page.locator('.hall-preview')).toHaveCount(0);
  await page.getByLabel('Event name', { exact: true }).fill('An evening together');
  await page.getByLabel('Event date', { exact: true }).fill('2027-07-18');
  await page.getByLabel('Estimated guests', { exact: true }).fill('48');
  await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
  const wave = page.locator('.handa-page-wave');
  await expect(wave).toHaveCount(1);
  const box = await wave.boundingBox();
  expect(box.width).toBeLessThan(1440);
  expect(box.width).toBeGreaterThan(100);
  await wave.evaluate(el => el.getAnimations({subtree:true}).forEach(a => { a.pause(); a.currentTime=65; }));
  await page.screenshot({ path: `../design/expressive-motion/brief-wave-${width}.png` });
  await wave.evaluate(el => el.getAnimations({subtree:true}).forEach(a => a.play()));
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
