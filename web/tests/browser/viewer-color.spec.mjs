import { test, expect } from '@playwright/test';
for (const width of [1440, 390])
  test(`viewer replacements retain natural color and larger solid thumbnails at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./#gallery');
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
    const viewer = page.locator('.constellation-viewer');
    await expect(viewer).toBeVisible();
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    const colors = await viewer
      .locator('.venue-lightbox-image img')
      .evaluate((el) => ({
        filter: getComputedStyle(el).filter,
        back: getComputedStyle(el.parentElement).backgroundColor,
      }));
    expect(colors).toEqual({ filter: 'none', back: 'rgb(238, 236, 229)' });
    await page.getByRole('button', { name: 'Next inspiration', exact: true }).click();
    await expect(viewer.getByRole('heading', { name: 'Debuts', exact: true })).toBeVisible();
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    for (const name of ['View gatherings', 'View weddings', 'View celebrations'])
      await viewer.getByRole('button', { name, exact: true }).click();
    await expect(viewer.getByRole('heading', { name: 'Celebrations', exact: true })).toBeVisible();
    await expect(page.locator('.constellation-flight')).toHaveCount(0);
    const picture = await viewer.locator('.venue-lightbox-image img').boundingBox();
    expect(Math.abs(picture.width - picture.height)).toBeLessThan(1);
    const thumbs = await viewer
      .locator('.constellation-viewer-nav button')
      .evaluateAll((nodes) =>
        nodes.map((el) => ({
          width: el.getBoundingClientRect().width,
          opacity: getComputedStyle(el).opacity,
        filter: getComputedStyle(el.querySelector('img')).filter,
        square: el.querySelector('.event-photo').getBoundingClientRect().width / el.querySelector('.event-photo').getBoundingClientRect().height,
        })),
      );
    expect(thumbs.every(thumb => Math.abs(thumb.square - 1) < 0.01)).toBe(true);
    await viewer.locator('.constellation-viewer-nav').screenshot({ path: `../qa/square-viewer-${width}.png` });
    expect(
      thumbs.every(
        (thumb) => thumb.width >= 95 && thumb.opacity === '1' && thumb.filter === 'none',
      ),
    ).toBe(true);
  });
