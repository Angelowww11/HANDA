import { pointAtPhoto } from './orbit-pointer.mjs';
import { test, expect } from '@playwright/test';
import { revealExperience } from './experience.helpers.mjs';

for (const width of [1440, 390]) {
  test(`the loader releases a delayed photograph promptly when skipped at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/images/wedding-*.webp', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1700));
      await route.continue();
    });
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s', exact: true });
    await expect(intro).toBeVisible();
    await page.getByRole('button', { name: 'Skip introduction', exact: true }).click();
    await expect(intro).toHaveCount(0, { timeout: 1000 });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect
      .poll(() =>
        page
          .locator('.venue-hero-image img')
          .evaluate((img) => img.complete && img.naturalWidth > 0),
      )
      .toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}

test('the introduction keeps text beside the photograph and the line follows scrolling', async ({
  page,
}) => {
  await page.goto('./#venue');
  const line = page.locator('.thread-draw');
  expect(await line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset))).toBe(1);
  await page.locator('.venue-detail').scrollIntoViewIfNeeded();
  await expect(page.locator('.venue-manifesto-followup')).toContainText(
    'Welcome to Alberto’s Banquet Hall.',
  );
  await expect
    .poll(() =>
      page
        .locator('.venue-manifesto-followup p')
        .first()
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.98);
  const text = await page.locator('.venue-manifesto-followup').boundingBox();
  const photo = await page.locator('.venue-detail').boundingBox();
  expect(
    Math.min(text.y + text.height, photo.y + photo.height) - Math.max(text.y, photo.y),
  ).toBeGreaterThan(150);
  await page
    .locator('.venue-heritage')
    .evaluate((el) =>
      window.scrollTo({ top: scrollY + el.getBoundingClientRect().top - 100, behavior: 'instant' }),
    );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(0.95);
  const middle = await line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));
  await page.locator('.venue-heritage').evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().bottom - innerHeight * 0.1,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(middle);
  // Reversing the scroll reverses the existing path instead of replaying a timer.
  await page.locator('.venue-heritage').evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.9,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeGreaterThan(0.98);
  await page.locator('.venue-heritage').evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().bottom - innerHeight * 0.1,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(0.01);
});

test('desktop navigation opens on hover, retracts, and remains available from the keyboard', async ({
  page,
}) => {
  await page.goto('./#venue');
  const reveal = page.getByRole('button', { name: 'Show website navigation' });
  const nav = page.locator('.venue-desktop-nav');
  await expect(page.locator('.venue-reading-progress')).toHaveCount(0);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-theme', 'paper');
  await expect(nav).toHaveAttribute('inert', '');
  // Moving within the header must work without another entry into its outer boundary.
  await page.mouse.move(700, 30);
  await reveal.focus();
  await page.keyboard.press('Escape');
  await expect(nav).toHaveAttribute('inert', '');
  await page.keyboard.press('Tab');
  await reveal.hover();
  await expect(nav).not.toHaveAttribute('inert', '');
  await expect
    .poll(() => nav.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0.98);
  await page.mouse.move(700, 400);
  await expect(nav).toHaveAttribute('inert', '');
  await expect
    .poll(() => nav.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeLessThan(0.02);
  await reveal.focus();
  await expect(nav).not.toHaveAttribute('inert', '');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'The venue' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(reveal).toBeFocused();
  await expect(nav).toHaveAttribute('inert', '');
});

test('desktop Menu clicks open and close the photographic navigation', async ({ page }) => {
  await page.goto('./#venue');
  const button = page.getByRole('button', { name: 'Show website navigation' });
  const menu = page.locator('#venue-mobile-nav');
  await button.click();
  await expect(menu).toHaveClass(/is-open/);
  await expect(menu.getByRole('link', { name: /The venue/ })).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await button.click();
  await expect(menu).not.toHaveClass(/is-open/);
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  await button.click();
  await menu.getByRole('link', { name: /Contact/ }).click();
  await expect(menu).not.toHaveClass(/is-open/);
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#venue-contact-title')).toBeInViewport();
});

test('the loader retains one visible thread and releases the completed page', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s', exact: true });
  await expect(intro).toBeVisible();
  await expect(intro.locator('.intro-thread-ink')).toHaveCount(1);
  await expect
    .poll(() =>
      intro
        .locator('.intro-thread-ink')
        .evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
    )
    .toBeLessThan(0.9);
  await expect(intro).toHaveCount(0, { timeout: 6500 });
  await expect(page.locator('#site-stage')).not.toHaveAttribute('inert', '');
});

test('experience words remain level and gallery photographs keep orbiting on hover', async ({ page }) => {
  await page.goto('./#experience');
  await revealExperience(page);
  await expect(page.getByRole('link', { name: 'Begin your event', exact: true })).toBeInViewport();
  const ink = page.locator('.venue-experience-word--one .experience-word-ink');
  const before = await ink.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  await page.mouse.wheel(0, 220);
  await expect
    .poll(() => ink.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
    .toBe(before);

  await page.goto('./#gallery');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('.photo-constellation')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(2);
  const card = page.locator('.constellation-card').first();
  await page.locator('.constellation-stage').scrollIntoViewIfNeeded();
  await page.locator('.constellation-stage').hover({ position: { x: 1, y: 1 } });
  const caption = await card.locator('.constellation-picture').boundingBox();
  await pointAtPhoto(page,card,false);
  const after = await card.locator('.constellation-picture').boundingBox();
  expect(after.width).toBeCloseTo(caption.width, 0);
  await expect(card).toHaveCSS('animation-play-state','running');
  await pointAtPhoto(page,card);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('the mobile menu uses a separate fade entrance and animated close control', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#experience');
  const button = page.getByRole('button', { name: 'Open website menu' });
  const before = await button
    .locator('span')
    .first()
    .evaluate((el) => getComputedStyle(el).transform);
  await button.click();
  const close = page.getByRole('button', { name: 'Close website menu' });
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await expect
    .poll(() =>
      close
        .locator('span')
        .first()
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .not.toBe(before);
  const menu = page.locator('#venue-mobile-nav');
  await expect(menu.getByRole('link', { name: /The venue/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('inert', '');
  await expect(menu).not.toBeVisible();
});
