import { test, expect } from './auth.fixture.mjs';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import path from 'node:path';
async function receipt(page) {
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    const event = state.events.find((event) => event.id === state.selectedId);
    event.name = 'A celebration together';
    event.date = '2027-06-18';
    event.motif = 'Forest & gold';
    event.submissionReference = 'HND-QA-INVITATION';
    event.palette = ['#355744', '#bb934e'];
    event.placements = event.placements.map((placement) =>
      ['round-set', 'long-set'].includes(placement.itemId)
        ? { ...placement, customColor: '#355744', cushionColor: '#bb934e' }
        : placement,
    );
    localStorage.setItem('handa.prototype.v1', JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole('tab', { name: 'Event brief', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Your brief is with us.', exact: true }),
  ).toBeVisible();
}
test('the submitted invitation folds, seals, preserves its plan and downloads a real PNG', async ({
  page,
}) => {
  await receipt(page);
  const card = page.locator('.brief-receipt');
  await expect(card).toHaveAttribute('data-invitation-state', 'folding');
  await expect(card).toHaveAttribute('data-invitation-state', 'complete');
  await expect(card.locator('.receipt-reference')).toContainText('HND-QA-INVITATION');
  await expect(card.locator('.invitation-card canvas')).toBeVisible();
  if (process.env.HANDA_CAPTURE === '1')
    await card.screenshot({ path: path.resolve('../design/dec17/signature-e-invitation.png') });
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download as image', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('HANDA-HND-QA-INVITATION.png');
  const metadata = await sharp(await readFile(await download.path())).metadata();
  expect(metadata.format).toBe('png');
  expect(metadata.width).toBe(1200);
  expect(metadata.height).toBe(1700);
  await page.getByRole('tab', { name: 'Floor plan', exact: true }).click();
  await page.getByRole('tab', { name: 'Event brief', exact: true }).click();
  await expect(card).toHaveAttribute('data-invitation-state', 'complete');
});
test('the invitation fits 390px with a still envelope under reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await receipt(page);
  await expect(page.locator('.brief-receipt')).toHaveAttribute('data-invitation-state', 'complete');
  expect(
    await page
      .locator('.invitation-envelope-flap')
      .evaluate((el) => getComputedStyle(el).transform),
  ).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await expect(page.getByRole('link', { name: 'Back to home', exact: true })).toHaveAttribute(
    'href',
    '#home',
  );
});
