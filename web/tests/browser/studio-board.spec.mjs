import { test, expect } from './auth.fixture.mjs';
for (const width of [320, 850, 1366]) {
  test(
    'the studio uses the event photo and palette, fits the saved brief and reveals catalog matches at ' +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
      await page.goto('./#studio');
      await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
      await page.evaluate(() => {
        const key = 'handa.prototype.v1';
        const s = JSON.parse(localStorage.getItem(key));
        s.events[0].type = 'Corporate';
        s.events[0].palette = ['#374633', '#FEFEFE'];
        localStorage.setItem(key, JSON.stringify(s));
      });
      await page.reload();
      await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
      const floor = page.getByRole('tab', { name: 'Floor plan' });
      await floor.press('ArrowRight');
      await expect(page.getByRole('tab', { name: 'Design board' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(page.locator('.board-sample img')).toHaveAttribute('src', /corporate/);
      await expect(page.locator('.board-palette')).toContainText('#374633');
      await page.getByRole('button', { name: /Garden ceremony/ }).click();
      const results = page.getByRole('region', { name: 'Catalog matches' });
      await expect(results).toBeFocused();
      await expect(results).toBeInViewport();
      await expect(results.locator('.furniture-preview').first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await page.getByRole('tab', { name: 'Design board' }).press('Home');
      await expect(page.locator('.brief-layout')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    },
  );
}

test('floor plan shortcuts focus this brief without changing the next event', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#studio');
  for (const [stage, target] of [
    ['Contact', '[data-step="4"] h2'],
    ['Review', '.create-actions [type="submit"]'],
  ]) {
    await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
    await page.locator('.planner-jump summary').click();
    await page
      .locator('.planner-jump')
      .getByRole('button', { name: new RegExp(stage) })
      .click();
    await expect(page.locator(target)).toBeFocused();
    await expect(page.locator(target)).toBeInViewport();
    expect(await page.evaluate(() => sessionStorage.getItem('handa.brief-step-intent'))).toBeNull();
    await page.getByRole('tab', { name: 'Floor plan' }).click();
  }
});
