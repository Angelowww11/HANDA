import { test, expect } from './auth.fixture.mjs';
for (const width of [390, 1440])
  test(
    'the layout designer replaces the lighting toggle and supports undo at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./#studio');
      await expect(page.getByRole('button', { name: 'Evening' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Design a layout', exact: true }).click();
      const modal = page.getByRole('dialog');
      await modal.getByLabel('Seating arrangement').selectOption('Banquet rows');
      await modal.locator('textarea').fill('Blush flowers and a cake table');
      await modal.getByText('Generate layout').click();
      await expect(modal).toContainText('100 seats');
      await expect(modal).toContainText('Cake display table');
      await expect(modal).toContainText('Banquet dining set');
      await modal.getByText('Use this layout').click();
      await expect(modal).toHaveCount(0);
      await expect(page.getByText('100 / 100', { exact: true }).first()).toBeVisible();
      if (width === 390) await page.getByRole('button', { name: 'Tools', exact: true }).click();
      await page.getByRole('button', { name: /^Undo/ }).first().click();
      await expect(page.getByText('80 / 100', { exact: true }).first()).toBeVisible();
    },
  );
