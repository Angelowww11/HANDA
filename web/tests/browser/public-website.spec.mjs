import { test, expect } from '@playwright/test';

test('public home gates direct studio access and preserves the destination', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A PLACE TOcome TOGETHER.');
  await expect(page.locator('.app-shell')).toHaveCount(0);
  await page.mouse.wheel(0, 1500);
  await page.getByRole('button', { name: 'Show website navigation' }).hover();
  await page.getByRole('link', { name: 'Alberto’s Banquet Hall home', exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.mouse.wheel(0, 1200);
  await page.getByRole('button', { name: 'Show website navigation' }).hover();
  await page.getByRole('link', { name: 'Alberto’s Banquet Hall home', exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goto('./#studio');
  await expect(page.getByRole('heading', { name: 'Make room for your moment.' })).toBeVisible();
  await expect(page.locator('.app-shell')).toHaveCount(0);
  await page.getByLabel('What should we call you?').fill('Venue tester');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.locator('.page-studio')).toBeVisible();
  await expect(page).toHaveURL(/#studio$/);
  await page.getByRole('link', { name: 'Skip to main content' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await expect(page).toHaveURL(/#studio$/);
  await page.reload();
  await expect(page.locator('.page-studio')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out of demo' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A PLACE TO');
  await page.goto('./#create');
  await expect(page.getByRole('button', { name: 'Continue with demo account' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('gallery inspiration carries its occasion into the booking form', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#gallery');
  await page.getByRole('button', { name: 'View debuts inspiration' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading')).toHaveText('Debuts');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('heading')).toHaveText('Celebrations');
  await page.keyboard.press('ArrowLeft');
  await dialog.getByRole('button', { name: 'Plan this occasion' }).click();
  await expect(page.getByRole('button', { name: 'Continue with demo account' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.locator('.page-create')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Occasion', exact: true })).toHaveValue('Debut');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await expect(page).toHaveTitle('Step 1 of 6: Occasion · Alberto’s event planner');
});

test('phone menu closes with Escape and routes without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Open website menu' });
  await menu.click();
  await expect(page.getByRole('button', { name: 'Close website menu' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page
    .getByRole('navigation', { name: 'Mobile website navigation' })
    .getByRole('link', { name: 'Contact' })
    .click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect
    .poll(() =>
      page
        .locator('[data-section="contact"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-solid', '');
  const headerBottom = await page
    .locator('.venue-header')
    .evaluate((el) => el.getBoundingClientRect().bottom);
  const contactLabelTop = await page
    .locator('.venue-contact-head .venue-kicker')
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(contactLabelTop).toBeGreaterThan(headerBottom);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.getByRole('link', { name: 'Start planning' }).click();
  await expect(page.getByRole('button', { name: 'Continue with demo account' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('scroll gallery cards travel continuously, reverse, and clean up on navigation', async ({
  page,
}) => {
  await page.goto('./#occasions');
  await expect(page.locator('.venue-gallery-stage')).toHaveClass(/is-pinned/);
  await expect(page.locator('.occasion-deck.has-deck-motion')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Skip gallery' })).toHaveCount(0);
  const deck = page.locator('.occasion-deck');
  const offset = () =>
    page
      .locator('.venue-slide')
      .nth(1)
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42 / el.clientHeight);
  const move = (progress) =>
    deck.evaluate((el, fraction) => {
      const box = el.getBoundingClientRect();
      window.scrollTo({
        top: scrollY + box.top + (box.height - innerHeight) * fraction,
        behavior: 'instant',
      });
    }, progress);
  await deck.scrollIntoViewIfNeeded();
  await move(1 / 6);
  await expect.poll(offset).toBeGreaterThan(0.24);
  await expect.poll(offset).toBeLessThan(0.8);
  await page.getByRole('button', { name: 'Show debuts' }).click();
  await expect.poll(() => page.locator('.venue-gallery-count').textContent()).toBe('02');
  await expect.poll(offset).toBeLessThan(0.02);
  await expect(page.locator('.venue-slide').nth(1)).not.toHaveAttribute('inert', '');
  await page.getByRole('button', { name: 'Show weddings' }).click();
  await expect.poll(() => page.locator('.venue-gallery-count').textContent()).toBe('01');
  await expect.poll(offset).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Show website navigation' }).hover();
  await page.locator('.venue-desktop-nav').getByRole('link', { name: 'Sign in' }).click();
  await expect(page.locator('.venue-auth')).toBeVisible();
  await expect(page.locator('.pin-spacer')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Alberto’s' }).click();
  await expect(page.locator('.occasion-deck.has-deck-motion')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('reduced motion shows every occasion without a pinned scroll scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('.pin-spacer')).toHaveCount(0);
  await expect(page.locator('.venue-slide[inert]')).toHaveCount(0);
  await expect(page.locator('.venue-slide')).toHaveCount(4);
  await page.getByRole('button', { name: 'View gatherings inspiration' }).click();
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Gatherings');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByText('Can I choose a premade package?', { exact: true }).click();
  await expect(page.locator('details[open]')).toContainText(
    'Celebration, Signature, and Venue styling',
  );
});

test('enquiry saves a local draft without claiming to send it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#contact');
  await page.getByLabel('Your name', { exact: true }).fill('Venue QA');
  await page.getByLabel('Email address', { exact: true }).fill('venue-qa@example.com');
  await page.getByLabel('A little about your plans').fill('A sample wedding with 80 guests.');
  await page.getByRole('button', { name: 'Save enquiry draft' }).click();
  await expect(page.locator('.venue-enquiry').getByRole('status')).toContainText(
    'It has not been sent to the venue.',
  );
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('handa.enquiry-draft.v1')).message),
  ).toBe('A sample wedding with 80 guests.');
  await page.reload();
  await expect(page.getByLabel('Your name', { exact: true })).toHaveValue('Venue QA');
  await expect(page.getByLabel('A little about your plans')).toHaveValue(
    'A sample wedding with 80 guests.',
  );
});
