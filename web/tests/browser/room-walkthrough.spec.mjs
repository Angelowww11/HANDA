import { test, expect } from './auth.fixture.mjs';
import path from 'node:path';
async function open(page) {
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  await page
    .locator('.room-canvas canvas')
    .first()
    .evaluate((el) => (el.dataset.instance = 'editing-canvas'));
  await page.getByRole('button', { name: 'Preview room', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Preview your room', exact: true })).toBeVisible();
}
test('the room camera uses saved items and any key returns to the same editing canvas', async ({
  page,
}) => {
  await open(page);
  await expect(page.locator('.walk-item')).toHaveCount(9);
  await expect(page.locator('.walk-table-top')).toHaveCount(8);
  const first = await page.locator('.walk-camera').evaluate((el) => getComputedStyle(el).transform);
  await expect
    .poll(() => page.locator('.walk-camera').evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(first);
  if (process.env.HANDA_CAPTURE === '1')
    await page
      .getByRole('dialog', { name: 'Preview your room', exact: true })
      .screenshot({ path: path.resolve('../design/dec17/signature-d-room-preview.png') });
  await page.keyboard.press('a');
  await expect(page.getByRole('dialog', { name: 'Preview your room', exact: true })).toHaveCount(0);
  await expect(page.locator('.room-canvas canvas').first()).toHaveAttribute(
    'data-instance',
    'editing-canvas',
  );
  await expect(page.getByRole('button', { name: 'Preview room', exact: true })).toBeFocused();
});
test('the six-second camera returns to editing and pointer input interrupts a new preview', async ({
  page,
}) => {
  await open(page);
  await expect(page.locator('.room-walkthrough')).toHaveAttribute('data-walk-mode', 'moving');
  await expect(page.getByRole('dialog', { name: 'Preview your room', exact: true })).toHaveCount(
    0,
    { timeout: 7000 },
  );
  await page.getByRole('button', { name: 'Preview room', exact: true }).click();
  await page.locator('.room-walkthrough').click();
  await expect(page.getByRole('dialog', { name: 'Preview your room', exact: true })).toHaveCount(0);
  await expect(page.locator('.room-canvas canvas').first()).toHaveAttribute(
    'data-instance',
    'editing-canvas',
  );
});
test('reduced motion presents a static plan without tilt at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.room-walkthrough')).toHaveAttribute('data-walk-mode', 'still');
  await expect(page.locator('.walk-camera')).toHaveCount(0);
  await expect(page.locator('.room-walkthrough .mini-plan')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('dialog', { name: 'Preview your room', exact: true })).toHaveCount(0);
});
