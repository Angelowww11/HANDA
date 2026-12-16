import { test, expect } from './auth.fixture.mjs';

async function canvasGeometry(page) {
  const canvas = page.locator('.room-canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.locator('.konvajs-content').boundingBox();
  const scale = Math.min((box.width - 56) / 22, (box.height - 56) / 15);
  return {
    at: (x, y) => ({
      x: box.x + (box.width - 22 * scale) / 2 + x * scale,
      y: box.y + (box.height - 15 * scale) / 2 + y * scale,
    }),
  };
}

async function expectSteadyCanvas(page) {
  const sizes = await page
    .locator('.room-canvas')
    .first()
    .evaluate(async (host) => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const samples = [];
      for (let i = 0; i < 45; i++) {
        await new Promise(requestAnimationFrame);
        const stage = host.querySelector('.konvajs-content');
        samples.push([stage.getBoundingClientRect().width, host.getBoundingClientRect().height]);
      }
      return samples;
    });
  for (const dimension of [0, 1]) {
    const values = sizes.map((size) => size[dimension]);
    expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
  }
}

test('adding tables cannot create a canvas resize loop, including fractional widths and zoom', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas .konvajs-content').first()).toBeVisible();
  for (const width of [1365, 1281, 1133, 1025]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.getByRole('button', { name: 'Round dining set', exact: true }).click();
    await page.getByRole('button', { name: /Add to floor plan/ }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expectSteadyCanvas(page);
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
    await expectSteadyCanvas(page);
    await page.getByRole('button', { name: 'Fit room to view', exact: true }).click();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Add items', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Chiavari chair/ })
    .click();
  await page.getByRole('button', { name: /Add to floor plan/ }).click();
  await expectSteadyCanvas(page);
  await page.getByRole('button', { name: 'Tools', exact: true }).click();
  await page.getByRole('button', { name: 'Measure', exact: true }).click();
  await expectSteadyCanvas(page);
  expect(errors).toEqual([]);
});

test('measurement works over furniture, by dragging, and after changing units', async ({
  page,
}) => {
  await page.goto('./#studio');
  await page.getByRole('button', { name: 'Measure', exact: true }).click();
  let geometry = await canvasGeometry(page);
  let a = geometry.at(3, 5),
    b = geometry.at(6, 9);
  await page.mouse.click(a.x, a.y);
  await page.mouse.click(b.x, b.y);
  await expect(page.locator('.measure-result')).toContainText('5 m');
  await page.getByRole('button', { name: 'Advanced tools' }).click();
  await page.getByLabel('Display units').selectOption('ft');
  await expect(page.locator('.measure-result')).toContainText('16.4 ft');
  await page.getByRole('button', { name: 'Clear measurement' }).click();
  await page.getByLabel('Display units').selectOption('m');
  geometry = await canvasGeometry(page);
  a = geometry.at(4, 4);
  b = geometry.at(7, 8);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator('.measure-result')).toContainText('5 m');
  await expectSteadyCanvas(page);
});

test('layer order and custom fabric colors survive undo, duplication, save, and reload', async ({
  page,
}) => {
  await page.goto('./#studio');
  await page.getByRole('button', { name: 'Round dining set', exact: true }).click();
  await page.getByRole('button', { name: /Add to floor plan/ }).click();
  const selection = page.locator('.selection-sheet');
  await selection.getByLabel('Custom fabric color hex code').fill('#9876ab');
  await selection.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(selection.getByLabel('Custom fabric color hex code')).toHaveValue('#9876ab');
  await selection.getByRole('button', { name: 'Send to back', exact: true }).click();
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await expect(page.locator('.placement-rows button').last()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Undo placement' }).click();
  await expect(page.locator('.placement-rows button').first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Redo placement' }).click();
  await expect(page.locator('.placement-rows button').last()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Save layout', exact: true }).click();
  const saved = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    return state.events.find((e) => e.id === state.selectedId).placements;
  });
  expect(saved[0].customColor).toBe('#9876ab');
  expect(saved.filter((p) => p.customColor === '#9876ab')).toHaveLength(2);
  await page.reload();
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await page.locator('.placement-rows button').last().click();
  await expect(selection.getByLabel('Custom fabric color hex code')).toHaveValue('#9876ab');
  await selection.getByRole('button', { name: 'Bring to front', exact: true }).click();
  await expect(page.locator('.placement-rows button').first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('each occasion keeps an image and the celebration switcher changes the selected event', async ({
  page,
}) => {
  await page.goto('./#overview');
  const before = await page.locator('.hero-content h2').innerText();
  await page.getByRole('button', { name: 'Next celebration' }).click();
  await expect(page.locator('.hero-content h2')).not.toHaveText(before);
  await page.getByRole('button', { name: 'Continue planning', exact: true }).click();
  await expect(page.getByLabel('Selected event')).toHaveValue('gabrielle');
  await page.getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.locator('.celebration-image .event-photo img')).toHaveCount(3);
  await expect
    .poll(() =>
      page
        .locator('.celebration-image .event-photo img')
        .evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0)),
    )
    .toBe(true);
});
