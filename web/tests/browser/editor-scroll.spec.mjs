import { test, expect } from './auth.fixture.mjs';
test.setTimeout(30000);

async function room(page) {
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  const canvas = page.locator('.room-canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  const point = await canvas.evaluate(host => {
    const b = host.querySelector('.konvajs-content').getBoundingClientRect();
    const s = Math.min((b.width - 56) / 22, (b.height - 56) / 15);
    return { x: b.x + (b.width - 22*s)/2 + 3*s, y: b.y + (b.height - 15*s)/2 + 5*s };
  });
  return { canvas, point };
}
async function geometry(page, canvas) {
  return { page: await page.evaluate(() => scrollY), box: await canvas.boundingBox(), camera: await canvas.getAttribute('data-camera-y'), zoom: await canvas.getAttribute('data-zoom') };
}
test('the item editor locks background wheel, zoom and keys, then restores scrolling', async ({ page }) => {
  await page.setViewportSize({width:1280,height:600});
  const { canvas, point } = await room(page);
  await page.mouse.click(point.x, point.y, {button:'right'});
  const menu = page.getByRole('dialog', {name:'Edit Round dining set'});
  await expect(menu).toBeVisible();
  const before = await geometry(page, canvas);
  await page.mouse.move(1265, 120);
  await page.mouse.wheel(0, 250);
  await page.keyboard.down('Control');
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, -200);
  await page.keyboard.up('Control');
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(100);
  expect(await geometry(page, canvas)).toEqual(before);
  await menu.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => menu.evaluate(n => n.scrollTop)).toBeGreaterThan(50);
  expect(await geometry(page, canvas)).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(canvas).toBeFocused();
  await page.mouse.move(1265, 120);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before.page);
});
test('the canvas wheel pans and zooms without moving the document; Fit restores its camera', async ({ page }) => {
  const {canvas, point} = await room(page);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(40, 80);
  await expect(canvas).toHaveAttribute('data-camera-y', '-80');
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -80);
  await page.keyboard.up('Control');
  await expect.poll(async () => Number(await canvas.getAttribute('data-zoom'))).toBeGreaterThan(1);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.getByRole('button', {name:/Fit room/}).click();
  await expect(canvas).toHaveAttribute('data-camera-y', '0');
  await expect(canvas).toHaveAttribute('data-zoom', '1');
});
test('a touch long press opens the same item editor', async ({page}) => {
  const { canvas, point } = await room(page);
  await canvas.locator('canvas').first().dispatchEvent('pointerdown', {pointerType:'touch',pointerId:2,button:0,buttons:1,clientX:point.x,clientY:point.y,bubbles:true});
  await expect(page.getByRole('dialog',{name:'Edit Round dining set'})).toBeVisible({timeout:1500});
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog',{name:'Edit Round dining set'})).toHaveCount(0);
});
