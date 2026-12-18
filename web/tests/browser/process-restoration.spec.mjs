import { test, expect } from './auth.fixture.mjs';
for (const width of [390, 1440])
  for (const step of [1, 2, 3, 4, 5, 6]) {
    test('the public guide opens brief step ' + step + ' at ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./#venue');
      const chapter = page.locator('.guide-chapter').nth(step - 1);
      if (step !== 1) await chapter.locator('button').click();
      await chapter.locator('a').click();
      await page.getByRole('button', { name: 'Continue with demo account' }).click();
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(step));
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight - innerHeight - 80));
      await expect(page.getByRole('progressbar')).toBeInViewport();
    });
  }
