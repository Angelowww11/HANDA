import { test, expect } from './auth.fixture.mjs';
import sharp from 'sharp';
for (const width of [390, 1440]) {
  test(
    'the starting package tracks guests and reaches Review without a photo at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('./#create');
      const action = (name) => page.getByRole('button', { name, exact: true }).click();
      await page.getByLabel('Event name', { exact: true }).fill('Rosa & Noel');
      await page.getByLabel('Event date', { exact: true }).fill('2027-10-20');
      await action('Choose Celebration package');
      await expect(page.locator('.package-detail')).toContainText('100 seats');
      await page.getByLabel('Estimated guests', { exact: true }).fill('64');
      await expect(page.locator('.package-detail')).toContainText('64 seats');
      await action('Choose Signature package');
      await expect(page.locator('.package-detail')).toContainText('64 seats');
      await action('Continue to style');
      await action('Forest & gold');
      await action('Back');
      const guests = page.getByLabel('Estimated guests', { exact: true });
      await guests.fill('76');
      await expect(page.locator('.package-detail')).toContainText('76 seats');
      await guests.fill('64');
      await expect(page.locator('.package-detail')).toContainText('64 seats');
      const colors = await page.evaluate(() => {
        const { draft } = JSON.parse(localStorage.getItem('handa.brief-form.v2.demo.new'));
        const table = draft.placements.find((p) => p.itemId === 'round-set');
        return [table.customColor, table.cushionColor];
      });
      expect(colors).toEqual(['#355744', '#bb934e']);
      await action('Continue to style');
      await action('Continue to venue');
      await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
      await expect(page.locator('.brief-embedded-planner .room-arrival')).toHaveAttribute(
        'data-arrival-state',
        'ready',
      );
      await page.evaluate(() => {
        window.reviewPhotos = [];
        const watch = () => {
          for (const photo of document.querySelectorAll(
            '.event-preview-photo, .room-arrival-photo, .carried-photograph, .plan-flight',
          )) {
            const { width, height } = photo.getBoundingClientRect();
            if (
              width &&
              height &&
              photo.checkVisibility({ opacityProperty: true, visibilityProperty: true })
            )
              window.reviewPhotos.push(photo.className);
          }
          if (!document.querySelector('.review-section')) requestAnimationFrame(watch);
        };
        watch();
      });
      await action('Review');
      await expect(page.locator('.review-mini-plan')).toContainText('64 seats for 64 guests');
      expect(await page.evaluate(() => window.reviewPhotos)).toEqual([]);
      await action('03 Venue');
      await action('Continue to inspiration');
      await action('Continue to contact');
      await page.getByLabel('Contact name', { exact: true }).fill('Rosa');
      await page.getByLabel('Email address', { exact: true }).fill('rosa@example.com');
      await page
        .getByLabel(
          'I understand that this prototype saves my event and contact details in this browser only.',
        )
        .check();
      await page.evaluate(() => {
        window.photoFlash = false;
        new MutationObserver(() => {
          if (
            document.querySelector(
              '.carried-photograph, img[style*="view-transition-name: carried"]',
            )
          )
            window.photoFlash = true;
        }).observe(document.body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['style'],
        });
      });
      await action('Continue to review');
      await expect(page.locator('.review-mini-plan')).toContainText('64 seats for 64 guests');
      await expect(page.locator('.review-section img,.event-preview img')).toHaveCount(0);
      await expect(page.locator('.review-estimate')).toContainText('under your budget');
      await expect(
        page.getByRole('heading', { name: 'A little look before we begin.' }),
      ).toBeFocused();
      expect(await page.evaluate(() => window.photoFlash)).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.waitForTimeout(450);
      await sharp(await page.screenshot())
        .webp()
        .toFile('../qa/review-' + width + '.webp');
    },
  );
  test('the owner sees event identity, proposal and corrections at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#overview');
    if (width === 390) await page.locator('.menu-button').click();
    await page.getByRole('button', { name: /Owner workspace Switch demo role/i }).click();
    await expect(page.locator('.owner-start-actions')).toContainText('Maya & Luis');
    await page.getByRole('button', { name: 'Cost scenario', exact: true }).click();
    await expect(page.locator('.scenario-identity')).toContainText('Maya & Luis');
    const checks = page.getByRole('region', { name: 'Feasibility checks' });
    await expect(checks.locator('li')).toHaveCount(6);
    await expect(checks.locator('li').first()).toContainText('Seats for 100 guests');
    await expect(checks).toContainText('88 seats');
    await checks.scrollIntoViewIfNeeded();
    await page.waitForTimeout(550);
    await sharp(await page.screenshot())
      .webp()
      .toFile('../qa/checks-' + width + '.webp');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.getByRole('button', { name: 'Item patterns', exact: true }).click();
    const sources = page.locator('.rule-sources').first();
    await sources.locator('summary').click();
    await expect(sources.locator('li').first()).toContainText('branch');
  });
}

test('a custom table number survives a package change and a guest correction', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#create');
  const action = (name) => page.getByRole('button', { name, exact: true }).click();
  await page.getByLabel('Event name', { exact: true }).fill('Edited package');
  await page.getByLabel('Event date', { exact: true }).fill('2027-08-01');
  await action('Choose Signature package');
  await action('Continue to style');
  await action('Forest & gold');
  await action('Continue to venue');
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await page.locator('.placement-rows button').filter({ hasText: 'Table 1 ·' }).click();
  const number = page.locator('.selection-sheet').getByLabel('Table number', { exact: true });
  await number.fill('42');
  await number.press('Enter');
  const saved = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem('handa.brief-form.v2.demo.new')).draft.placements,
    );
  await expect.poll(async () => (await saved()).some((p) => p.tableNumber === 42)).toBe(true);
  const before = await saved();
  await action('01 Occasion');
  await action('Choose Celebration package');
  await page.getByLabel('Estimated guests', { exact: true }).fill('55');
  await expect(page.locator('.package-detail')).toContainText('Your current layout stays in place');
  expect(await saved()).toEqual(before);
});
