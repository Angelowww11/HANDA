import { expect } from '@playwright/test';
// Playwright waits for stationary targets. Use real pointer coordinates for the moving orbit.
export async function pointAtPhoto(page, card, click = true) {
  await expect(card).toBeInViewport();
  await expect(card.locator('.constellation-picture')).toBeVisible();
  const box = await card.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await expect(card).toHaveJSProperty('disabled', false);
  expect(
    await card.evaluate((node, { x, y }) => node.contains(document.elementFromPoint(x, y)), {
      x,
      y,
    }),
  ).toBe(true);
  if (click) await page.mouse.click(x, y);
}
