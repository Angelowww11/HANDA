import { pointAtPhoto } from './orbit-pointer.mjs';
import { test, expect } from '@playwright/test';
for (const width of [390, 1440])
  test(`the public site uses photographs instead of hall and dining decorations at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#gallery');
    await expect(
      page.locator(
        '.hall-dressing,.closing-table,.venue-image-cursor,.venue-hero-light,.intro-plate',
      ),
    ).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'View weddings inspiration' })).toBeVisible();
    await page.locator('.constellation-stage').hover({position:{x:1,y:1}});
    await pointAtPhoto(page,page.getByRole('button', { name: 'View weddings inspiration' }));
    await expect(page.locator('.venue-lightbox')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('./#contact');
    await expect(page.getByRole('button', { name: 'Save enquiry draft' })).toBeVisible();
    await page.screenshot({ path: `../qa/stage3-contact-${width}.png` });
    expect(errors).toEqual([]);
  });
test('an unknown page keeps its return action without the plate and cutlery', async ({ page }) => {
  await page.goto('./#unknown-page');
  await expect(page.locator('.venue-missing h1')).toBeVisible();
  await expect(page.locator('.closing-table,.missing-table')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '#home');
});
