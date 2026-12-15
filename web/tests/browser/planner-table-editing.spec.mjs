import { test, expect } from './auth.fixture.mjs';
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';

async function editFirstTable(page) {
  const canvas = page.locator('.room-canvas').first();
  await expect(canvas.locator('.konvajs-content')).toBeVisible();
  await canvas.scrollIntoViewIfNeeded();
  const point = await canvas.evaluate((host) => {
    const box = host.querySelector('.konvajs-content').getBoundingClientRect();
    const scale = Math.min((box.width - 56) / 22, (box.height - 56) / 15);
    return {
      x: box.x + (box.width - 22 * scale) / 2 + 3 * scale,
      y: box.y + (box.height - 15 * scale) / 2 + 5 * scale,
    };
  });
  await page.mouse.click(point.x, point.y, { button: 'right' });
  const editor = page.getByRole('dialog', { name: 'Edit Round dining set' });
  await expect(editor).toBeVisible();
  return editor;
}
async function apply(input, value) {
  await input.fill(String(value));
  await input.press('Enter');
}
async function savedPlacements(page) {
  return page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    return state.events.find((event) => event.id === state.selectedId).placements;
  });
}

test('the right-click editor scrolls within a short viewport and keeps chair and number edits', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('./#studio');
  const editor = await editFirstTable(page);
  const box = await editor.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(11);
  expect(box.y + box.height).toBeLessThanOrEqual(489);
  expect(await editor.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(30);
  const before = await page.evaluate(() => ({
    page: scrollY,
    canvas: document.querySelector('.room-canvas').scrollTop,
  }));
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await page.mouse.wheel(0, 560);
  await expect.poll(() => editor.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  const after = await page.evaluate(() => ({
    page: scrollY,
    canvas: document.querySelector('.room-canvas').scrollTop,
  }));
  expect(after).toEqual(before);
  await editor.evaluate((el) => el.scrollTo(0, 0));
  await apply(editor.getByLabel('Table number', { exact: true }), 2);
  await expect(editor.getByRole('alert')).toContainText('already in use');
  await expect(editor.getByLabel('Table number', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(editor.getByLabel('Number of chairs', { exact: true })).not.toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await apply(editor.getByLabel('Table number', { exact: true }), 42);
  await expect(editor.getByLabel('Table number', { exact: true })).not.toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await apply(editor.getByLabel('Number of chairs', { exact: true }), 11);
  await expect(editor.getByRole('alert')).toContainText('0 to 10');
  await expect(editor.getByLabel('Number of chairs', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(editor.getByLabel('Table number', { exact: true })).not.toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await apply(editor.getByLabel('Number of chairs', { exact: true }), 6);
  await expect(editor.getByRole('alert')).toHaveCount(0);
  await expect(editor.getByLabel('Number of chairs', { exact: true })).not.toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(page.locator('.plan-stats')).toContainText('76 / 100');
  await page.screenshot({
    path: fileURLToPath(new URL('../../../qa/planner-editor-low-height.png', import.meta.url)),
  });
  // Saving outside the editor also commits a field that has not received Enter.
  await editor.getByLabel('Number of chairs', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Save layout', exact: true }).click();
  const saved = await savedPlacements(page);
  expect(saved[0].chairCount).toBe(5);
  expect(saved[0].tableNumber).toBe(42);
});

test('table duplication, undo and reload preserve chair count and colors with unique table numbers', async ({
  page,
}) => {
  await page.goto('./#studio');
  const editor = await editFirstTable(page);
  await apply(editor.getByLabel('Table number', { exact: true }), 42);
  await apply(editor.getByLabel('Number of chairs', { exact: true }), 6);
  await editor.getByRole('menuitemradio', { name: 'Use Walnut chairs' }).click();
  const selection = page.locator('.selection-sheet');
  await selection.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(selection.getByLabel('Number of chairs', { exact: true })).toHaveValue('6');
  await expect(selection.getByLabel('Table number', { exact: true })).not.toHaveValue('42');
  await expect(selection.getByLabel('Chair frame color hex code')).toHaveValue('#73543d');
  await expect(page.locator('.plan-stats')).toContainText('82 / 100');
  await page.getByRole('button', { name: 'Undo placement' }).click();
  await expect(page.locator('.plan-stats')).toContainText('76 / 100');
  await page.getByRole('button', { name: 'Redo placement' }).click();
  await expect(page.locator('.plan-stats')).toContainText('82 / 100');
  await page.getByRole('button', { name: 'Save layout', exact: true }).click();
  const saved = await savedPlacements(page);
  const tables = saved.filter((item) => item.tableNumber !== undefined);
  expect(new Set(tables.map((table) => table.tableNumber)).size).toBe(tables.length);
  expect(
    tables.filter((table) => table.chairCount === 6 && table.chairColor === '#73543d'),
  ).toHaveLength(2);
  await page.reload();
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await page.locator('.placement-rows button').filter({ hasText: 'Table 42' }).click();
  await expect(selection.getByLabel('Number of chairs', { exact: true })).toHaveValue('6');
  await expect(selection.getByLabel('Chair frame color hex code')).toHaveValue('#73543d');
  await page.locator('.room-canvas').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: fileURLToPath(new URL('../../../qa/planner-numbered-tables.png', import.meta.url)),
  });
});

test('the exported design sheet includes table numbers and edited chair quantities', async ({
  page,
}) => {
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    const event = state.events.find((event) => event.id === state.selectedId);
    event.guests = 70;
    event.placements[0].chairCount = 6;
    event.placements[0].tableNumber = 42;
    localStorage.setItem('handa.prototype.v1', JSON.stringify(state));
  });
  await page.reload();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'Quotations' })
    .click();
  await page.getByRole('button', { name: 'Generate quotation' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const pdf = await PDFDocument.load(await readFile(await (await download).path()));
  expect(pdf.getPageCount()).toBeGreaterThan(1);
  const texts = [];
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    if (
      !(object instanceof PDFRawStream) ||
      object.dict.get(PDFName.of('Subtype'))?.toString() === '/Image'
    )
      continue;
    let bytes = object.getContents();
    if (object.dict.get(PDFName.of('Filter'))?.toString().includes('FlateDecode'))
      bytes = inflateSync(bytes);
    const stream = Buffer.from(bytes).toString('latin1');
    for (const match of stream.matchAll(/<([\da-f]+)>\s*Tj/gi))
      texts.push(Buffer.from(match[1], 'hex').toString('latin1'));
  }
  const text = texts.join(' ');
  expect(text).toContain('Table 42');
  expect(text).toContain('6 x Gold Chiavari chair');
});
