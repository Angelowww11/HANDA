import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`printed invitation letters and photo leaves replay at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page
        .locator('.venue-hero-copy > .venue-kicker, .venue-section-top .venue-kicker')
        .evaluateAll((nodes) =>
          nodes.every((el) => parseFloat(getComputedStyle(el).fontSize) >= 12),
        ),
    ).toBe(true);
    expect(
      await page
        .locator('.venue-hero-foot small')
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(12);
    const letters = page.locator('.row-one .venue-heading-char');
    await expect(letters).toHaveCount(15);
    await expect
      .poll(() => letters.last().evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBe(1);
    await expect(page.locator('.venue-type-band')).toHaveAttribute('aria-hidden', 'true');
    const picture = page.locator('.venue-portrait .event-photo');
    await picture.scrollIntoViewIfNeeded();
    await expect(picture.locator('.venue-photo-shutter')).toHaveCount(3);
    await expect
      .poll(() =>
        picture
          .locator('.venue-photo-shutter')
          .last()
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m22),
      )
      .toBe(0);
    const caption = page.locator('.venue-portrait figcaption');
    expect(
      await caption.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(12);
    await page.screenshot({ path: `../qa/printed-photo-${width}.png` });
    await page.locator('.venue-hero').scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        picture
          .locator('.venue-photo-shutter')
          .last()
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m22),
      )
      .toBe(1);
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        picture
          .locator('.venue-photo-shutter')
          .last()
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m22),
      )
      .toBe(0);
    await page.locator('.venue-manifesto-copy').scrollIntoViewIfNeeded();
    const story = page.locator('.venue-story-char');
    await expect
      .poll(() => story.first().evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBe(1);
    const detail = page.locator('.venue-detail .event-photo');
    await detail.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        detail
          .locator('.venue-photo-shutter')
          .first()
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m22),
      )
      .toBe(0);
    await expect(detail.locator('img')).toBeVisible();
    expect(await detail.locator('img').evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(
      true,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
