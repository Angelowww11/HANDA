import { test, expect } from './auth.fixture.mjs';
async function style(page) {
  await page.goto('./#create');
  await page.getByLabel('Event name', { exact: true }).fill('A palette in the hall');
  await page.getByLabel('Event date', { exact: true }).fill('2027-08-12');
  await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
}
test('theme choices keep the photograph and update the event palette without an illustrated hall', async ({ page }) => {
  await style(page);
  await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
  await expect(page.locator('.hall-preview-stage')).toHaveCount(0);
  await expect(page.locator('.event-preview-photo img')).toBeVisible();
  await expect(page.getByLabel('Exact colors or motif', { exact: true })).toHaveValue('Forest & gold');
  await expect(page.locator('.preview-palette i').first()).toHaveAttribute('title', '#355744');
  await page.getByRole('button', { name: 'Rose & mauve', exact: true }).click();
  await page.getByRole('button', { name: 'Navy & champagne', exact: true }).click();
  await expect(page.getByLabel('Exact colors or motif', { exact: true })).toHaveValue('Navy & champagne');
  await expect(page.locator('.preview-palette i').first()).toHaveAttribute('title', '#263c5c');
});

test('keyboard colours work at 390px with reduced motion and persist in an existing floor plan', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await style(page);
  await page.getByRole('button', { name: 'Forest & gold', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Continue to venue', exact: true }).click();
  await page.getByRole('button', { name: 'Design my layout', exact: true }).click();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await page.getByRole('button', { name: '02 Style', exact: true }).first().click();
  await page.getByRole('button', { name: 'Black & gold', exact: true }).click();
  await expect(page.locator('.hall-preview-stage')).toHaveCount(0);
  await page.getByRole('button', { name: '03 Venue', exact: true }).first().click();
  await page.reload();
  const colours = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((key) => key === 'handa.brief-form.v2.demo.new');
    return JSON.parse(localStorage.getItem(key))
      .draft.placements.filter((p) => ['round-set', 'long-set'].includes(p.itemId))
      .map((p) => p.customColor);
  });
  expect(colours.length).toBeGreaterThan(0);
  expect(colours.every((colour) => colour === '#262526')).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
