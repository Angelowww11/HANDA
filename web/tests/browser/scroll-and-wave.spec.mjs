import { pointAtPhoto } from './orbit-pointer.mjs';
import { test, expect } from './auth.fixture.mjs';
for (const width of [390, 1440]) {
  test(`gallery photographs and captions remain usable after a scroll round trip at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#gallery');
    const card = page.locator('.constellation-card').first();
    await page.locator('.constellation-stage').scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    await page.locator('.constellation-stage').hover({ position: { x: 1, y: 1 } });
    await pointAtPhoto(page,card);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.locator('.constellation-stage').scrollIntoViewIfNeeded();
    await expect(card).toHaveAccessibleName('View weddings inspiration');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}
test('newer workspace navigation interrupts a route and leaves the editor ready', async ({
  page,
}) => {
  await page.goto('./#overview');
  const nav = page.getByRole('navigation', { name: 'Main navigation', exact: true });
  await page.getByRole('button', { name: 'Create an event', exact: true }).click();
  await nav.getByRole('button', { name: 'Quotations', exact: true }).click();
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await expect(page.locator('.handa-shockwave-ink,.handa-shockwave-frame')).toHaveCount(0);
});
test('the footer keeps each wordmark letter in its final slot', async ({ page }) => {
  await page.goto('./#contact');
  const mark = page.locator('.venue-signature');
  await mark.scrollIntoViewIfNeeded();
  expect(await mark.locator('[data-letter]').allTextContents()).toEqual(Array.from('ALBERTO’S'));
  await expect(mark).toHaveAttribute('href', '#home');
});
