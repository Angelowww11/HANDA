import { test, expect } from './auth.fixture.mjs';

test('the floor plan stays measured and edits an item beside the pointer', async ({ page }) => {
  await page.goto('./#studio');
  const canvas = page.locator('.room-canvas').first();
  await expect(canvas.locator('.konvajs-content')).toBeVisible();

  const stageWidth = () =>
    canvas.evaluate((host) => ({
      host: host.clientWidth,
      stage: Number.parseFloat(host.querySelector('.konvajs-content')?.style.width ?? '0'),
    }));
  await expect.poll(async () => (await stageWidth()).stage).toBeGreaterThan(300);

  const position = await canvas.evaluate((host) => {
    const bounds = host.querySelector('.konvajs-content').getBoundingClientRect();
    const width = host.clientWidth;
    const height = Math.max(265, Math.min(580, width * 0.72));
    const scale = Math.min((width - 56) / 22, (height - 56) / 15);
    const ox = (width - 22 * scale) / 2;
    const oy = (height - 15 * scale) / 2;
    return { x: bounds.left + ox + 3 * scale, y: bounds.top + oy + 5 * scale };
  });
  await page.mouse.click(position.x, position.y, { button: 'right' });
  await expect(page.getByRole('dialog', { name: 'Edit Round dining set' })).toBeVisible();
  await page.getByRole('menuitem', { name: /Rotate right/ }).click();
  await expect(canvas.locator('.konvajs-content')).toBeVisible();
  await expect(page.locator('.plan-legend')).toContainText('Unsaved changes');

  for (let i = 0; i < 3; i++) {
    await page.getByRole('tab', { name: 'Design board' }).click();
    await page.getByRole('tab', { name: 'Floor plan' }).click();
    await expect
      .poll(async () => {
        const width = await stageWidth();
        return Math.abs(width.stage - width.host);
      })
      .toBeLessThan(2);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => {
      const width = await stageWidth();
      return Math.abs(width.stage - width.host);
    })
    .toBeLessThan(2);
});
