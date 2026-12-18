import { test, expect } from '@playwright/test';
for (const width of [1440, 390])
  test(`the photographic collection opens, exchanges and releases its cards at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#gallery');
    await expect(page.locator('.constellation-card')).toHaveCount(8);
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page
          .locator('.photo-constellation')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(2);
    await page.locator('.constellation-stage').hover({ position: { x: 1, y: 1 } });
    await page.getByRole('button', { name: 'View weddings inspiration', exact: true }).click();
    await expect(page.locator('.constellation-flight')).toHaveCount(1);
    const ratio = await page.locator('.constellation-flight').evaluate((wrapper) => {
      const outer = new DOMMatrix(getComputedStyle(wrapper).transform),
        inner = new DOMMatrix(getComputedStyle(wrapper.firstElementChild).transform);
      return Math.abs(outer.a * inner.a - outer.d * inner.d);
    });
    expect(ratio).toBeLessThan(0.005);
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    await page.getByRole('button', { name: 'Next inspiration', exact: true }).click();
    await expect(page.locator('.constellation-flight')).toHaveCount(2);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('heading', { name: 'Gatherings', exact: true })).toBeVisible();
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    await page.getByRole('button', { name: 'View a softer palette', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'A softer palette', exact: true }),
    ).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    await expect(page.locator('.venue-lightbox-image img')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.constellation-viewer')).not.toBeVisible();
    await expect(
      page.getByRole('button', { name: 'View weddings inspiration', exact: true }),
    ).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
    expect(errors).toEqual([]);
  });
