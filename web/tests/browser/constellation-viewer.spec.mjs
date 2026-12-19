import { pointAtPhoto } from './orbit-pointer.mjs';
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
    // Observe the moving crop before clicking. A busy browser can finish its
    // 760ms movement before Playwright returns from the click action.
    await page.evaluate(() => {
      window.flightProbe = { max: 0, ratio: 0, tinted: false };
      const observer = new MutationObserver(() => {
        const flights = [...document.querySelectorAll('.constellation-flight')];
        window.flightProbe.max = Math.max(window.flightProbe.max, flights.length);
        for (const wrapper of flights) {
          const outer = new DOMMatrix(getComputedStyle(wrapper).transform);
          const inner = new DOMMatrix(getComputedStyle(wrapper.firstElementChild).transform);
          const style = getComputedStyle(wrapper.firstElementChild);
          const frame = getComputedStyle(wrapper);
          window.flightProbe.tinted ||=
            style.filter !== 'none' ||
            style.opacity !== '1' ||
            frame.filter !== 'none' ||
            frame.opacity !== '1' ||
            frame.backgroundColor !== 'rgba(0, 0, 0, 0)';
          window.flightProbe.ratio = Math.max(
            window.flightProbe.ratio,
            Math.abs(outer.a * inner.a - outer.d * inner.d),
          );
        }
      });
      observer.observe(document.querySelector('.constellation-viewer'), {
        childList: true,
        subtree: true,
        attributeFilter: ['style'],
      });
    });
    await pointAtPhoto(page,page.getByRole('button', { name: 'View weddings inspiration', exact: true }));
    await expect.poll(() => page.evaluate(() => window.flightProbe.max)).toBe(1);
    const ratio = await page.evaluate(() => window.flightProbe.ratio);
    expect(ratio).toBeLessThan(0.005);
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    await page.getByRole('button', { name: 'Next inspiration', exact: true }).click();
    await expect.poll(() => page.evaluate(() => window.flightProbe.max)).toBe(2);
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    expect(await page.evaluate(() => window.flightProbe.tinted)).toBe(false);
    expect(await page.evaluate(() => window.flightProbe.ratio)).toBeLessThan(0.005);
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
