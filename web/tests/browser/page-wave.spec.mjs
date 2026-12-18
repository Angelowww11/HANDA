import { test, expect } from './auth.fixture.mjs';

async function recordChanges(page) {
  await page.addInitScript(() => {
    window.plannerMotionFrames = [];
    const sample = () => {
      if (document.documentElement.dataset.slideState === 'running') {
        const surface = document.querySelector('.wizard-fields[data-motion-phase], #main-content[data-motion-phase]');
        if (surface) {
          const style = getComputedStyle(surface);
          window.plannerMotionFrames.push({
            opacity: Number(style.opacity),
            contentMoves: Array.from(surface.querySelectorAll('.celebration, [data-step]:not([hidden]) > *'))
              .some(element => {
                const value = getComputedStyle(element).translate;
                return value !== 'none' && value.split(' ').some(part => Math.abs(parseFloat(part)) > 0.1);
              }),
            transform: style.transform,
            wave: Boolean(document.querySelector('.handa-page-wave')),
            visibleSteps: surface.querySelectorAll('[data-step]:not([hidden])').length,
          });
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
}

const settled = (page) => expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');

test('planner pages move the new cards while the workspace stays in its resting position', async ({ page }) => {
  await recordChanges(page);
  await page.goto('./#overview');
  const before = await page.locator('.sidebar').boundingBox();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await settled(page);
  const frames = await page.evaluate(() => window.plannerMotionFrames);
  expect(frames.length).toBeGreaterThan(0);
  expect(frames.some(frame => frame.contentMoves)).toBe(true);
  expect(frames.every(frame => frame.opacity === 1)).toBe(true);
  expect(frames.every(frame => frame.transform === 'none' && !frame.wave)).toBe(true);
  expect(await page.locator('.sidebar').boundingBox()).toEqual(before);
  await expect(page.locator('#main-content')).toHaveCSS('opacity', '1');
  await expect(page.locator('#main-content')).toHaveCSS('transform', 'none');
});

for (const width of [1440, 390]) test(`brief steps move in sequence without a cover or overlapping sections at ${width}px`, async ({ page }) => {
  await recordChanges(page);
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('./#create');
  await expect(page.locator('.hall-preview')).toHaveCount(0);
  await page.getByLabel('Event name', { exact: true }).fill('An evening together');
  await page.getByLabel('Event date', { exact: true }).fill('2027-07-18');
  await page.getByLabel('Estimated guests', { exact: true }).fill('48');
  await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The look and feel', exact: true })).toBeVisible();
  await settled(page);
  const frames = await page.evaluate(() => window.plannerMotionFrames);
  expect(frames.some(frame => frame.contentMoves)).toBe(true);
  expect(frames.every(frame => frame.opacity === 1)).toBe(true);
  expect(frames.every(frame => frame.transform === 'none' && !frame.wave && frame.visibleSteps <= 1)).toBe(true);
  await expect(page.locator('.wizard-fields')).toHaveCSS('opacity', '1');
  await expect(page.getByLabel('Exact colors or motif', { exact: true })).toBeEditable();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('newer navigation interrupts a planner transition and keeps the latest destination', async ({ page }) => {
  await page.goto('./#overview');
  await expect(page.getByRole('navigation', {name:'Main navigation'})).toBeVisible();
  await page.evaluate(() => {
    const nav = document.querySelector('[aria-label="Main navigation"]');
    for (const label of ['My events', 'Quotations', 'Payments'])
      [...nav.querySelectorAll('button')].find(button => button.textContent.startsWith(label))?.click();
  });
  await expect(page).toHaveURL(/#payments$/);
  await expect(page.locator('.page-payments')).toBeVisible();
  await settled(page);
  await expect(page.locator('.handa-page-wave')).toHaveCount(0);
  await expect(page.locator('#main-content')).toHaveCSS('opacity', '1');
});

test('a reduced-motion change releases a planner transition without a cover or disabled controls', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'My events 3', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settled(page);
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(page.locator('.handa-page-wave')).toHaveCount(0);
  await expect(page.locator('#main-content')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', {name:'Create an event', exact:true})).toBeEnabled();
});
