import { test, expect } from './auth.fixture.mjs';

for (const width of [1440, 768, 390])
  test('the six steps have one visible action at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#venue');
    const guide = page.locator('.brief-guide');
    await expect(guide.getByRole('button')).toHaveCount(6);
    for (let i = 5; i >= 0; i--) {
      const control = guide.getByRole('button').nth(i);
      await control.focus();
      await page.keyboard.press('Enter');
      await expect(control).toHaveAttribute('aria-expanded', 'true');
      await expect(guide.getByRole('link')).toHaveCount(1);
      await expect(guide.getByRole('link')).not.toHaveText(/Start here/i);
      expect(await guide.evaluate((el) => el.scrollWidth <= innerWidth)).toBeTruthy();
    }
  });
test('reduced motion removes the process pin and direct links open their step', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#venue');
  await expect(page.locator('.brief-guide')).not.toHaveClass(/has-process-pin/);
  await page.locator('.guide-chapter button').nth(3).click();
  const start = page.getByRole('link', { name: 'Add inspiration' });
  await start.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4');
  await expect(page.getByRole('heading', { name: 'Your inspiration', exact: true })).toBeVisible();
});
