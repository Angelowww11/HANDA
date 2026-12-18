import { test, expect } from './auth.fixture.mjs';

for (const width of [1366, 390]) {
  test('seating comparison and single undo at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('./#studio');
    await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
    const open = page.getByRole('button', { name: 'Find seats', exact: true });
    await open.click();
    const preview = page.getByRole('dialog', { name: 'Seating options' });
    await expect(preview).toContainText('45,500');
    await preview.getByRole('button', { name: /Banquet tables/ }).click();
    await expect(preview.getByRole('button', { name: /Banquet tables/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.keyboard.press('Escape');
    await expect(preview).toHaveCount(0);
    await expect(page.locator('.plan-stats')).toContainText('80 / 100');
    await open.click();
    await expect(preview).toBeVisible();
    await page.waitForTimeout(440);
    await page.screenshot({ path: '../qa/seat-options-' + width + '.png' });
    await preview.getByRole('button', { name: 'Add 20 seats' }).click();
    await expect(page.locator('.plan-stats')).toContainText('100 / 100');
    await expect(page.locator('.plan-status')).toContainText('Your guests have seats');
    await expect(page.locator('.room-canvas')).toBeFocused();
    await expect(page.getByRole('button', { name: 'Review', exact: true })).toBeEnabled();
    await page.keyboard.press('Control+z');
    await expect(page.locator('.plan-stats')).toContainText('80 / 100');
    await page.keyboard.press('Control+Shift+z');
    await expect(page.locator('.plan-stats')).toContainText('100 / 100');
    await expect(page.locator('.plan-save-status')).toHaveText('Saved');
    await page.reload();
    await expect(page.locator('.plan-stats')).toContainText('100 / 100');
    expect(errors).toEqual([]);
  });
}
