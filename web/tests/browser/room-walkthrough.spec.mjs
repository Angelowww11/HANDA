import { test, expect } from './auth.fixture.mjs';
for (const width of [390, 1440])
  test(
    '3D room uses the measured layout and keeps the editor intact at ' + width,
    async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      if (width === 390) await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./#studio');
      await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
      const editor = await page.locator('.room-canvas canvas').first().elementHandle();
      const open = page.getByRole('button', { name: 'Preview room', exact: true });
      await open.click();
      const modal = page.getByRole('dialog');
      const view = modal.locator('.scene-host canvas');
      await expect(view).toHaveAttribute('data-view', 'overview', { timeout: 20000 });
      await expect
        .poll(async () => Number(await view.getAttribute('data-calls')))
        .toBeGreaterThan(0);
      expect(Number(await view.getAttribute('data-calls'))).toBeLessThanOrEqual(10);
      await expect(modal.locator('option')).toHaveCount(10);
      const select = modal.getByLabel('Camera position');
      await select.selectOption('entrance');
      const picture = await view.screenshot();
      await select.selectOption('table-1');
      await expect(view).toHaveAttribute('data-view', 'table-1');
      expect((await view.screenshot()).equals(picture)).toBe(false);
      await modal.getByText('Turn right').click();
      await modal.getByText('Zoom out').click();
      if (width === 390) await expect(modal.getByText('Take a tour')).toHaveCount(0);
      else {
        await modal.getByText('Take a tour').click();
        await expect(view).toHaveAttribute('data-view', 'tour');
      }
      await modal.getByText('Reset view').click();
      await expect(view).toHaveAttribute('data-view', 'overview');
      expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
      await page.keyboard.press('Escape');
      await expect(modal).toHaveCount(0);
      expect(
        await page
          .locator('.room-canvas canvas')
          .first()
          .evaluate((e, original) => e === original, editor),
      ).toBe(true);
      await expect(open).toBeFocused();
      expect(errors).toEqual([]);
    },
  );
test('a device without WebGL keeps a measured plan and a working return button', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : orig.call(this, type, ...args);
    };
  });
  await page.goto('./#studio');
  await page.getByRole('button', { name: 'Preview room', exact: true }).click();
  await expect(page.getByText(/3D is unavailable/)).toBeVisible();
  await expect(page.locator('.room-walkthrough .mini-plan')).toBeVisible();
  await page.getByText('Return to editing', { exact: true }).click();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
});
