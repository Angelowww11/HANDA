import { test, expect } from './auth.fixture.mjs';

for (const width of [390, 1440]) {
  test(
    'the occasion preview stays filled and follows the last choice at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await page.goto('./#create');
      const frame = page.locator('.event-preview-photo');
      await frame.locator('img').evaluate((img) => img.decode());
      const select = page.getByRole('combobox', { name: 'Occasion', exact: true });
      await page.evaluate(() => {
        window.printFrames = [];
        const record = () => {
          const host = document.querySelector('.event-preview-photo');
          if (!host) return;
          const img = host.querySelector('img');
          const prior = host.querySelector('.brief-previous-print');
          if (prior && host.dataset.exchange) {
            const a = prior.getBoundingClientRect(),
              b = img.getBoundingClientRect();
            const style = getComputedStyle(img);
            window.printFrames.push({
              seam: Math.abs(
                host.dataset.exchange === 'next' ? a.right - b.left : b.right - a.left,
              ),
              opacity: style.opacity,
              surfaceOpacity: getComputedStyle(img.parentElement).opacity,
              mask: getComputedStyle(img.parentElement).clipPath,
              filter: style.filter,
              old: getComputedStyle(prior).backgroundImage,
            });
          }
          if (!window.stopSampling) requestAnimationFrame(record);
        };
        record();
      });
      await select.selectOption('Birthday');
      await expect.poll(() => page.evaluate(() => window.printFrames.length)).toBeGreaterThan(1);
      const frames = await page.evaluate(() => {
        window.stopSampling = true;
        return window.printFrames;
      });
      expect(
        frames.every(
          (f) =>
            f.opacity === '1' &&
            f.surfaceOpacity === '1' &&
            f.mask === 'none' &&
            f.filter === 'none' &&
            f.old.includes('wedding-') &&
            f.seam < 2,
        ),
      ).toBe(true);
      await select.selectOption('Corporate');
      await select.selectOption('Debut');
      await expect(frame.locator('img')).toHaveAttribute('src', /debut/);
      await expect(frame.locator('img')).toBeVisible();
      await expect(frame.locator('.brief-previous-print')).toHaveCount(0);
      if (width < 600) {
        await page.getByRole('button', { name: 'View details', exact: true }).click();
        await expect(page.locator('#brief-estimate')).toBeVisible();
        await page.getByRole('button', { name: 'Hide details', exact: true }).click();
        await expect(page.locator('#brief-estimate')).toBeHidden();
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await select.selectOption('Wedding');
      await expect(frame.locator('.brief-previous-print')).toHaveCount(0);
      await expect(frame.locator('img')).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
}

test('the next and previous overview controls move the photo in opposite directions', async ({
  page,
}) => {
  await page.goto('./#overview');
  const frame = page.locator('.hero-photo');
  await frame.locator('img').evaluate((img) => img.decode());
  for (const [control, direction] of [
    ['Next', 'next'],
    ['Previous', 'previous'],
  ]) {
    await page.getByRole('button', { name: control + ' celebration', exact: true }).click();
    await expect(frame).toHaveAttribute('data-exchange', direction);
    await expect(frame.locator('.brief-previous-print')).toHaveCount(0);
  }
});

test('all five owner reports fit without horizontal scrolling on a small phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('./#overview');
  await page.getByLabel('Open navigation').click();
  await page.getByRole('button', { name: /Owner workspace Switch demo role/ }).click();
  await page.evaluate(() => (location.hash = 'analytics'));
  const tabs = page.getByRole('navigation', { name: 'Owner reports' }).getByRole('button');
  await expect(tabs).toHaveCount(5);
  for (const tab of await tabs.all()) {
    await tab.click();
    await expect(tab).toHaveAttribute('aria-current', 'page');
    expect(
      await tab.evaluate(
        (el) =>
          el.getBoundingClientRect().right <= innerWidth && el.scrollWidth <= el.clientWidth + 1,
      ),
    ).toBe(true);
  }
});
