import { test, expect } from './auth.fixture.mjs';
test.setTimeout(30000);
test('the desktop editor places independently scrolling tools and properties beside the canvas', async ({
  page,
}) => {
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  const shelf = await page.locator('.design-shelf').boundingBox();
  const canvas = await page.locator('.room-canvas-frame').boundingBox();
  const inspector = await page.locator('.planner-inspector').boundingBox();
  expect(shelf.x + shelf.width).toBeLessThanOrEqual(canvas.x);
  expect(canvas.x + canvas.width).toBeLessThanOrEqual(inspector.x);
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await page.locator('.placement-rows button').filter({ hasText: 'Table 1 ·' }).click();
  await expect(page.locator('.planner-inspector .selection-sheet')).toBeVisible();
  await page.locator('.planner-inspector').scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await page.locator('.planner-inspector').hover();
  await page.mouse.wheel(0, 500);
  await expect
    .poll(() => page.locator('.planner-inspector').evaluate((n) => n.scrollTop))
    .toBeGreaterThan(30);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.screenshot({
    path: `${process.env.HANDA_CAPTURE_STAGE ? '../design/dec17' : '../qa'}/stage6-desktop-editor.png`,
  });
});
for (const width of [768, 390])
  test(`tools and properties use bottom sheets at ${width}px without remounting the canvas`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#studio');
    await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
    const canvas = page.locator('.room-canvas');
    await canvas
      .locator('canvas')
      .first()
      .evaluate((n) => (n.dataset.instance = 'same'));
    const frame = await canvas.boundingBox();
    await page.getByRole('button', { name: 'Tools', exact: true }).click();
    const tools = page.getByRole('dialog', { name: 'Floor plan tools' });
    await expect(tools).toBeVisible();
    expect(
      await tools.evaluate((n) => Math.abs(n.getBoundingClientRect().bottom - innerHeight)),
    ).toBeLessThan(2);
    await tools.getByRole('button', { name: 'Measure', exact: true }).click();
    await expect(tools).toHaveCount(0);
    await expect(page.locator('.measure-result')).toBeVisible();
    await page.getByRole('button', { name: /^Properties/ }).click();
    const properties = page.getByRole('dialog', { name: 'Item properties' });
    await expect(properties).toContainText('Select an item');
    await properties.getByRole('button', { name: 'Close dialog' }).click();
    await expect(properties).toHaveCount(0);
    await expect(canvas.locator('canvas').first()).toHaveAttribute('data-instance', 'same');
    expect((await canvas.boundingBox()).width).toBe(frame.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    await page.screenshot({
      path: `${process.env.HANDA_CAPTURE_STAGE ? '../design/dec17' : '../qa'}/stage6-editor-${width}.png`,
    });
  });
test('an empty plan offers three guest-based layouts and keeps its entrance clear', async ({
  page,
}) => {
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    s.events[0].placements = [];
    localStorage.setItem('handa.prototype.v1', JSON.stringify(s));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Add your first table' })).toBeVisible();
  for (const name of ['Wedding', 'Debut', 'Dinner'])
    await expect(
      page.locator('.planner-empty').getByRole('button', { name, exact: true }),
    ).toBeVisible();
  await page
    .locator('.planner-empty')
    .getByRole('button', { name: 'Wedding', exact: true })
    .click();
  await expect(page.locator('.planner-empty')).toHaveCount(0);
  await expect(page.locator('.plan-status')).toContainText('Your guests have seats');
  await expect(page.locator('.plan-save-status')).toHaveText('Saved');
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(page).toHaveURL(/#quotes$/);
});
