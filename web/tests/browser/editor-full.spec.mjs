import { test, expect } from './auth.fixture.mjs';

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [850, 950],
  [1366, 768],
  [1920, 1080],
]) {
  test('full view keeps the room and selection at ' + width, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height });
    if (width < 400) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#studio');
    await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
    const canvas = page.locator('.room-canvas');
    const snapshot = await canvas.boundingBox();
    await canvas
      .locator('canvas')
      .first()
      .evaluate((node) => (node.dataset.stable = 'yes'));
    await page.getByRole('button', { name: 'Full view', exact: true }).click();
    await expect(page.locator('.sidebar')).toBeHidden();
    await expect
      .poll(async () => (await canvas.boundingBox()).width)
      .toBeGreaterThan(snapshot.width);
    await page.waitForTimeout(300);
    const rect = await canvas.boundingBox();
    expect(rect.y + rect.height).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await page.screenshot({ path: '../qa/editor-full-' + width + '.png' });
    await page
      .locator('.work-details summary')
      .filter({ hasText: 'Placed items & layers' })
      .click();
    await page.locator('.placement-rows button').filter({ hasText: 'Table 1 ·' }).click();
    if (width <= 780) await page.getByRole('button', { name: /^Properties/ }).click();
    await page.locator('.plan-nudge summary').click();
    await page.getByRole('button', { name: 'Move selection right' }).click();
    await expect(page.locator('.plan-nudge')).toContainText('X 3.5 m');
    if (width <= 780) {
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Full view', exact: true })).toBeFocused();
    await expect(canvas.locator('canvas').first()).toHaveAttribute('data-stable', 'yes');
    await expect(page.locator('.placement-rows button[aria-pressed=true]')).toContainText('3.5 m');
    await page.keyboard.press('Control+z');
    await expect(page.locator('.placement-rows button[aria-pressed=true]')).toContainText(
      '3 m, 5 m',
    );
    expect(errors).toEqual([]);
  });
}
test('brief editor full view returns to the same draft', async ({ page }) => {
  await page.goto('./#create');
  await page.getByLabel('Event name', { exact: true }).fill('Spring wedding');
  await page.getByLabel('Event date', { exact: true }).fill('2028-01-09');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await page.getByRole('button', { name: 'Forest & gold' }).click();
  await page.getByRole('button', { name: 'Continue to venue' }).click();
  await page.getByRole('button', { name: 'Design my layout' }).click();
  await page.getByRole('button', { name: 'Full view', exact: true }).click();
  await expect(page.locator('.create-intro')).toBeHidden();
  await expect(page.locator('.plan-identity')).toBeInViewport();
  await page.getByRole('button', { name: 'Exit full view' }).click();
  await expect(page.getByLabel('Event name', { exact: true })).toHaveValue('Spring wedding');
  await expect(page.getByRole('button', { name: 'Continue to inspiration' })).toBeVisible();
});
