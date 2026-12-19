import { test, expect } from '@playwright/test';

async function expectReadableList(page) {
  const section = page.getByRole('region', { name: 'Your event brief' });
  await expect(section.locator('.pin-spacer')).toHaveCount(0);
  await expect(section.locator('.brief-stack')).toBeHidden();
  const copy = section.locator('li p');
  await expect(copy).toHaveCount(6);
  await expect
    .poll(() =>
      copy.evaluateAll((items) =>
        items.every(
          (item) =>
            getComputedStyle(item).opacity === '1' &&
            item.clientHeight <= item.parentElement.clientHeight,
        ),
      ),
    )
    .toBe(true);
  await expect(section.locator('a')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize().width,
  );
}

for (const width of [390, 1440]) {
  test(`motion changes restore the full list and then a single scroll sequence at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#venue');
    await expectReadableList(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const pin = page.locator('.setting-process .pin-spacer');
    await expect(pin).toHaveCount(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expectReadableList(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(pin).toHaveCount(1);
  });
}

test('the steps remain readable when a phone turns to landscape and back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#venue');
  const pin = page.locator('.setting-process .pin-spacer');
  await expect(pin).toHaveCount(1);
  await page.setViewportSize({ width: 844, height: 390 });
  await expectReadableList(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(pin).toHaveCount(1);
  await expect(pin.locator('li p').last()).toHaveCSS('opacity', '0');
});
