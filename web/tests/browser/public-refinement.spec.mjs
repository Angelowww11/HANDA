import { test, expect } from '@playwright/test';

test('the loading doors hold a narrow gap until the photograph is ready', async ({ page }) => {
  let releaseAssets;
  const assets = new Promise(resolve => { releaseAssets = resolve; });
  await page.route('**/images/wedding-*.webp', async route => {
    await assets;
    await route.continue().catch(() => {});
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const intro = page.locator('.venue-intro');
  await expect(intro).toHaveAttribute('data-door-state', 'held', { timeout: 5000 });
  await expect(intro).not.toHaveAttribute('data-phase', 'handover');
  await expect(intro).not.toHaveAttribute('data-assets-ready', 'true');
  const positions = await intro.locator('.venue-intro-door').evaluateAll(doors =>
    doors.map(door => new DOMMatrix(getComputedStyle(door).transform).m41 / door.getBoundingClientRect().width),
  );
  expect(positions[0]).toBeLessThan(-0.02);
  expect(positions[0]).toBeGreaterThan(-0.06);
  expect(positions[1]).toBeGreaterThan(0.02);
  expect(positions[1]).toBeLessThan(0.06);
  releaseAssets();
  await expect(intro).toHaveAttribute('data-phase', 'handover');
  await expect(intro).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`Menu uses dark and light section colors at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#venue');
    const header = page.locator('.venue-header');
    const menu = page.getByRole('button', {
      name: width > 900 ? 'Show website navigation' : 'Open website menu', exact: true,
    });
    const scenes = [
      ['.venue-manifesto', 'paper', 'rgb(35, 37, 32)', 'rgb(220, 226, 217)'],
      ['.venue-experience', 'image', 'rgb(244, 241, 232)', 'rgb(35, 37, 32)'],
      ['.venue-photo-journal', 'paper', 'rgb(35, 37, 32)', 'rgb(220, 226, 217)'],
      ['.venue-contact', 'image', 'rgb(244, 241, 232)', 'rgb(35, 37, 32)'],
    ];
    for (const [selector, theme, ink, fill] of scenes) {
      await page.locator(selector).evaluate(el =>
        window.scrollTo({ top: scrollY + el.getBoundingClientRect().top + 120, behavior: 'instant' }),
      );
      await expect(header).toHaveAttribute('data-theme', theme);
      await expect(menu).toHaveCSS('color', ink);
      await expect(menu).toHaveCSS('background-color', fill);
      await expect(menu).toBeInViewport();
    }
  });
}
