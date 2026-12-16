import { test, expect } from './auth.fixture.mjs';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const open = async (page, target) => {
  await button(page, target).click();
};
async function role(page, target) {
  await page
    .getByRole('button', { name: new RegExp(target + ' workspace Switch demo role', 'i') })
    .click();
}
async function capture(page, info, name) {
  await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' });
}
// This quotation fixture deliberately uses the catalog maximum on its two added tables.
async function fillNewTables(page) {
  const details = page.locator('.work-details').filter({ has: page.locator('.placement-rows') });
  if (!(await details.evaluate((el) => el.open))) await details.locator('summary').click();
  for (const number of [9, 10]) {
    await page
      .locator('.placement-rows button')
      .filter({ hasText: `Table ${number} ·` })
      .click();
    const chairs = page.locator('.selection-sheet').getByLabel('Number of chairs', { exact: true });
    await chairs.fill('10');
    await chairs.press('Enter');
  }
}
test('the drawing canvas snaps a dragged table and rotates it with the on-canvas handle', async ({
  page,
}) => {
  await page.goto('./#studio');
  await open(page, 'Advanced tools');
  const board = page.getByRole('region', { name: 'Measured room plan' }).locator('canvas').first();
  await board.scrollIntoViewIfNeeded();
  async function geometry() {
    const b = await board.boundingBox();
    const scale = Math.min((b.width - 56) / 22, (b.height - 56) / 15);
    return {
      scale,
      at: (x, y) => ({
        x: b.x + (b.width - 22 * scale) / 2 + x * scale,
        y: b.y + (b.height - 15 * scale) / 2 + y * scale,
      }),
    };
  }
  const grid = await geometry(),
    start = grid.at(3, 5),
    end = grid.at(3.82, 5.38);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 14 });
  await page.mouse.up();
  await expect(page.getByLabel('X position (m)')).toHaveValue('4');
  await expect(page.getByLabel('Y position (m)')).toHaveValue('5.5');
  await board.scrollIntoViewIfNeeded();
  const drawing = await geometry(),
    c = drawing.at(4, 5.5);
  const radius =
    Math.hypot((72 * 0.0254) / 2 + 0.04 + 15.75 * 0.0254, (15.5 * 0.0254) / 2) * drawing.scale + 20;
  await page.mouse.move(c.x, c.y - radius);
  await page.mouse.down();
  for (let i = 1; i <= 14; i++) {
    const a = (Math.PI * i) / 28;
    await page.mouse.move(c.x + Math.sin(a) * radius, c.y - Math.cos(a) * radius);
  }
  await page.mouse.up();
  await expect
    .poll(async () => Number(await page.getByLabel('Rotation (degrees)').inputValue()))
    .toBeGreaterThan(80);
  const rotation = Number(await page.getByLabel('Rotation (degrees)').inputValue());
  expect(rotation).toBeLessThan(100);
  await open(page, 'Save layout');
  await page.reload();
  await expect(page.locator('.plan-legend')).toContainText(/Saved · V\d+/);
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await page.locator('.placement-rows button').filter({ hasText: 'Table 1 ·' }).click();
  await open(page, 'Advanced tools');
  await expect(page.getByLabel('Rotation (degrees)')).toHaveValue(String(rotation));
});
test('the owner offers a priced floor plan and the customer applies the exact discount', async ({
  page,
}) => {
  await page.goto('./#overview');
  await role(page, 'Owner');
  await open(page, 'Cost scenario');
  await page.getByLabel('Quantity', { exact: true }).fill('3');
  await page.getByLabel('Discount (PHP)').fill('500');
  await open(page, 'Offer this setup to the customer');
  await expect(
    page.getByText('The customer can review this price and layout in Design studio.'),
  ).toBeVisible();
  await role(page, 'Customer');
  await open(page, 'Design studio');
  await page.getByText('Review the owner’s design option', { exact: false }).first().click();
  await expect(page.getByText(/proposed price includes a ₱500 discount/)).toBeVisible();
  await open(page, 'Apply priced option');
  await expect(page.getByText('104 / 100', { exact: true })).toBeVisible();
  await open(page, 'Review quotation');
  await open(page, 'Generate quotation');
  await expect(page.getByText('Owner design option discount', { exact: true })).toBeVisible();
  await expect(page.getByText('₱46,800', { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('₱46,800', { exact: true }).first()).toBeVisible();
});
test('an event moves from a measured design to an accepted quote, deposit, late addendum and delivery', async ({
  page,
}, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#studio');
  await expect(page.getByRole('heading', { name: 'Design studio' })).toBeVisible();
  await expect(page.getByText('80 / 100', { exact: true })).toBeVisible();
  await capture(page, info, 'studio');
  await page.getByRole('tab', { name: 'Design board' }).click();
  await page.getByLabel('Your request').fill('Sage round tables and ivory curtains');
  await open(page, 'Find catalog matches');
  await expect(page.getByText('Catalog ID drape')).toBeVisible();
  await open(page, 'Save request for review');
  await page.getByRole('tab', { name: 'Floor plan' }).click();
  await page.getByRole('button', { name: /^Browse all/ }).click();
  await page.getByLabel('Search the item catalog').fill('round dining');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Round dining set/ })
    .click();
  await open(page, 'Sage');
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await page.getByText('Materials and measurements', { exact: true }).click();
  await expect(page.getByText(/16 × Gold Chiavari chair/)).toBeVisible();
  await capture(page, info, 'catalog');
  await page.getByRole('button', { name: /Add to floor plan/ }).click();
  await fillNewTables(page);
  await expect(page.getByText('100 / 100', { exact: true })).toBeVisible();
  await open(page, 'Advanced tools');
  await expect(page.getByLabel('Snap to grid')).toBeChecked();
  await page.getByLabel('Grid spacing').selectOption('0.25');
  await page.getByLabel('Snap to grid').uncheck();
  await page.getByLabel('Snap to grid').check();
  await open(page, 'Pan');
  await open(page, 'Move');
  await open(page, 'Rotate 90°');
  await expect(page.getByLabel('Rotation (degrees)')).toHaveValue('90');
  await page.getByLabel('Rotation (degrees)').fill('37');
  await page.getByLabel('Rotation (degrees)').press('Enter');
  await page.getByLabel('Rotation (degrees)').fill('360');
  await page.getByLabel('Rotation (degrees)').press('Enter');
  await open(page, 'Rotate 90°');
  await expect(page.getByLabel('Rotation (degrees)')).toHaveValue('90');
  await page.getByLabel('Display units').selectOption('ft');
  await expect(page.getByLabel('X position (ft)')).toBeVisible();
  await open(page, 'Duplicate');
  await expect(page.getByText('110 / 100', { exact: true })).toBeVisible();
  await open(page, 'Undo placement');
  await expect(page.getByText('100 / 100', { exact: true })).toBeVisible();
  await open(page, 'Zoom in');
  await open(page, 'Fit room to view');
  await open(page, 'Measure');
  const canvas = page.getByRole('region', { name: 'Measured room plan' }).locator('canvas').first();
  await canvas.click({ position: { x: 135, y: 122 } });
  await canvas.click({ position: { x: 235, y: 122 } });
  await expect(page.locator('.measure-result')).toContainText(
    'Select a new start point to measure again.',
  );
  await open(page, 'Move');
  await open(page, 'Save layout');
  await page.reload();
  await expect(page.getByText('100 / 100', { exact: true })).toBeVisible();
  await open(page, 'Review quotation');
  await open(page, 'Generate quotation');
  await expect(page.getByText('₱45,500', { exact: true }).first()).toBeVisible();
  await role(page, 'Owner');
  await open(page, 'Quotations');
  await page.getByRole('checkbox', { name: /I checked the date/ }).check();
  await open(page, 'Approve quotation');
  await role(page, 'Customer');
  await open(page, 'Quotations');
  await page.getByRole('checkbox', { name: /I understand/ }).check();
  await open(page, 'Accept quotation');
  const ready = page.waitForEvent('download');
  await open(page, 'Download PDF');
  const doc = await PDFDocument.load(await readFile(await (await ready).path()));
  expect(doc.getPageCount()).toBeGreaterThan(1);
  await open(page, 'Payments');
  await page.getByRole('spinbutton').fill('5000');
  await page.getByPlaceholder('DEMO-001').fill('QA-RESERVATION');
  await open(page, 'Record sample payment');
  await role(page, 'Owner');
  await open(page, 'Payments');
  await open(page, 'Verify');
  await page.getByText('Sample reservation', { exact: false }).first().click();
  await page.getByLabel('Availability check or reason').fill('Sample date and venue available.');
  await open(page, 'Hold date');
  await expect(page.getByText('Held', { exact: true })).toBeVisible();
  await expect(page.getByText('₱40,500', { exact: true })).toBeVisible();
  await open(page, 'Agreements');
  await open(page, 'Prepare agreement');
  await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
  await open(page, 'Confirm as owner');
  await role(page, 'Customer');
  await open(page, 'Agreements');
  await page.getByRole('checkbox', { name: /I have reviewed/ }).check();
  await open(page, 'Confirm as customer');
  await open(page, 'Request a change');
  await page.getByLabel('Sample request date').fill('2026-12-12');
  await page.getByLabel('Reason for the change').fill('Add a sample cake display.');
  await open(page, 'Submit request');
  await role(page, 'Owner');
  await open(page, 'Agreements');
  const approve = page.getByRole('button', { name: /^Approve (addition|change)$/ });
  await expect(approve).toBeDisabled();
  await page
    .getByLabel('Owner exception and staffing check')
    .fill('The sample crew and stock can supply the display.');
  await approve.click();
  await role(page, 'Customer');
  await open(page, 'Agreements');
  await open(page, 'Accept change & updated total');
  await expect(page.getByText('₱46,700', { exact: true }).first()).toBeVisible();
  await role(page, 'Owner');
  await open(page, 'Agreements');
  await page.getByText('Record the actual setup', { exact: false }).first().click();
  await page.getByLabel('Evidence status').selectOption('Verified');
  await page
    .getByLabel('Evidence reference or observation')
    .fill('Fictional signed setup checklist.');
  await page.getByLabel('Materials (PHP)', { exact: true }).fill('5000');
  await page.getByLabel('Labor (PHP)', { exact: true }).fill('2500');
  await page.getByLabel('Transport (PHP)', { exact: true }).fill('800');
  await open(page, 'Save delivery record');
  await open(page, 'Owner dashboard');
  await expect(page.getByText(/19 completed events ·/)).toBeVisible();
  await open(page, 'Changes & delivery');
  await expect(page.getByText('Maya & Luis', { exact: true }).last()).toBeVisible();
  expect(errors).toEqual([]);
});
test('owner reports reconcile, explain rules, publish guidance and filter empty groups', async ({
  page,
}, info) => {
  await page.goto('./#overview');
  await role(page, 'Owner');
  await expect(page.getByRole('heading', { name: 'Owner dashboard' })).toBeVisible();
  await expect(page.getByText('₱970,500', { exact: true }).first()).toBeVisible();
  await capture(page, info, 'owner-dashboard');
  await open(page, 'Inquiries');
  await expect(page.getByText(/18 of 33 inquiries/)).toBeVisible();
  await open(page, 'Changes & delivery');
  await button(page, 'Inspect setup').first().click();
  await expect(page.getByRole('dialog')).toContainText('Signed');
  await open(page, 'Close dialog');
  await open(page, 'Item patterns');
  await page.getByLabel('Minimum confidence').selectOption('1');
  await expect(page.getByText('Lift', { exact: true }).first()).toBeVisible();
  await capture(page, info, 'patterns');
  await button(page, 'Review this option').first().click();
  await page
    .getByRole('dialog')
    .getByRole('textbox', { name: 'Customer guidance', exact: true })
    .fill('Review the table and backdrop together.');
  await page.getByRole('combobox', { name: 'Optional fabric finish' }).selectOption('Sage');
  await open(page, 'Publish guidance');
  await expect(
    page.getByText('Review the table and backdrop together.', { exact: true }),
  ).toBeVisible();
  await open(page, 'Cost scenario');
  await expect(page.getByRole('heading', { name: 'Compare a proposed setup' })).toBeVisible();
  await page.getByLabel('Quantity', { exact: true }).fill('3');
  await expect(page.getByText('Eligible for owner review.')).toBeVisible();
  await page.getByLabel('Discount (PHP)').fill('1000000');
  await expect(page.getByText(/above zero/)).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Owner reports' })
    .getByRole('button', { name: 'Overview', exact: true })
    .click();
  await open(page, 'More filters');
  await page.getByRole('combobox', { name: 'Event type', exact: true }).selectOption('Corporate');
  await page
    .getByRole('combobox', { name: 'Actual venue', exact: true })
    .selectOption('Alberto’s Main Hall');
  await expect(page.getByText('No completed events in this period.')).toBeVisible();
  await role(page, 'Customer');
  await open(page, 'Design studio');
  await page.getByText('Owner-approved options', { exact: true }).click();
  await expect(
    page.getByText('Review the table and backdrop together.', { exact: true }),
  ).toBeVisible();
  await open(page, 'Preview option');
  await expect(page.getByRole('dialog')).toContainText('Sage');
  await open(page, 'Dismiss');
  await page.getByRole('button', { name: /^Browse all/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Round dining set/ })
    .click();
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await page.getByRole('button', { name: /Add to floor plan/ }).click();
  await fillNewTables(page);
  await open(page, 'Preview option');
  await open(page, 'Apply to draft');
  await open(page, 'Save layout');
  await page.getByText('Materials to prepare', { exact: true }).click();
  await expect(page.getByText(/Sage round linen/)).toBeVisible();
});
test('mobile navigation, catalog, accessibility and layout stay within the viewport', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#overview');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  await open(page, 'Open navigation');
  await open(page, 'Design studio');
  await expect(page.getByText('80 / 100', { exact: true })).toBeVisible();
  await capture(page, info, 'mobile-studio');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  await open(page, 'Add items');
  await button(page, 'Textiles').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Gathered curtain/ })
    .click();
  await open(page, 'Blush');
  await capture(page, info, 'mobile-catalog');
  await open(page, 'Close dialog');
  await open(page, 'Open navigation');
  await role(page, 'Owner');
  await expect(page.getByRole('heading', { name: 'Owner dashboard' })).toBeVisible();
  await capture(page, info, 'mobile-dashboard');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});
