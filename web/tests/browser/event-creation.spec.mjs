import { test, expect } from './auth.fixture.mjs';
import sharp from 'sharp';

test('occasion pictures select the form type and keep the preview in sync', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#create');
  const occasion = page.getByRole('combobox', { name: 'Occasion', exact: true });
  await page.getByRole('button', { name: 'Choose Debut' }).click();
  await expect(occasion).toHaveValue('Debut');
  await expect(page.getByRole('button', { name: 'Choose Debut' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.preview-occasion')).toHaveText('Debut');
  await occasion.selectOption('Corporate');
  await expect(page.getByRole('button', { name: 'Choose Debut' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.locator('.preview-occasion')).toHaveText('Corporate');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('sample packages update the starter brief and keep customer edits', async ({ page }) => {
  await page.goto('./#create');
  const progress = page.getByRole('progressbar', { name: 'Event creation progress' });
  const request = page.getByLabel('What would you like in the setup?');
  await page.getByLabel('Event name').fill('Garden celebration');
  await page.getByLabel('Event date').fill('2027-08-12');
  await page.getByRole('button', { name: 'Choose Celebration package' }).click();
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '2');
  await expect(request).toHaveValue(/Celebration sample package/);

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('button', { name: 'Choose Signature package' }).click();
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '2');
  await expect(request).toHaveValue(/Signature sample package/);

  await request.fill('Use my own floral plan.');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('button', { name: 'Choose Custom package' }).click();
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await expect(request).toHaveValue('Use my own floral plan.');
});

test('a customer creates an event with a saved reference picture', async ({ page }) => {
  await page.goto('./#create');
  await expect(page.getByRole('heading', { name: 'Tell us what you imagine.' })).toBeVisible();
  const progress = page.getByRole('progressbar', { name: 'Event creation progress' });
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Event name').fill('Ariana’s 18th birthday');
  await page.getByRole('combobox', { name: 'Occasion', exact: true }).selectOption('Debut');
  await page.getByLabel('Event date').fill('2027-01-15');
  await page.getByRole('button', { name: 'Choose Signature package' }).click();
  await expect(page.getByRole('button', { name: 'Choose Signature package' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.package-detail')).toContainText('Modular stage');
  await expect(page.locator('.event-preview')).toContainText('Signature');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await expect(page.getByLabel('What would you like in the setup?')).toHaveValue(
    /Signature sample package/,
  );
  await page.getByRole('button', { name: 'Rose & mauve' }).click();
  await page
    .getByLabel('What would you like in the setup?')
    .fill('A flower backdrop and a clear dance floor.');
  await page.getByLabel('Palette color 1 hex code').fill('#687c65');
  await page.getByLabel('Exact colors or motif').fill('My garden palette');
  await page.getByRole('button', { name: 'Add a color' }).click();
  await page.getByLabel('Palette color 3 hex code').fill('#ede5d0');
  await page.getByRole('button', { name: 'Continue to venue' }).click();
  await page.getByRole('button', { name: 'Continue to inspiration' }).click();
  await page.getByLabel('I have permission to use the pictures I add.').check();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'inspiration.png',
    mimeType: 'image/png',
    buffer: await sharp({ create: { width: 24, height: 24, channels: 3, background: '#9AA57E' } })
      .png()
      .toBuffer(),
  });
  await expect(page.getByAltText('New reference: inspiration.png')).toBeVisible();
  await page.getByRole('button', { name: 'Continue to contact' }).click();
  await page.getByLabel('Contact name').fill('Ariana Santos');
  await page.getByLabel('Email address').fill('ariana@example.com');
  await page
    .getByLabel(
      'I understand that this prototype saves my event and contact details in this browser only.',
    )
    .check();
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '6');
  await expect(page.locator('.review-group').first()).toContainText('Signature');
  await page.getByRole('button', { name: 'Edit style', exact: true }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '2');
  await expect(page.getByLabel('Palette color 1 hex code')).toHaveValue('#687c65');
  await page.getByRole('button', { name: '06 Review', exact: true }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '6');
  await page.getByRole('button', { name: 'Edit occasion' }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await page.getByLabel('Event name').fill(' ');
  await page.getByRole('button', { name: '06 Review', exact: true }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '6');
  await page.getByRole('button', { name: 'Create event and open studio' }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await page.getByLabel('Event name').fill('Ariana’s 18th birthday');
  await page.getByRole('button', { name: '06 Review', exact: true }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '6');
  await page.getByRole('button', { name: 'Create event and open studio' }).click();
  await expect(page.getByRole('heading', { name: 'Design studio' })).toBeVisible();
  await page.getByRole('tab', { name: 'Event brief' }).click();
  await expect(page.getByLabel('Service interest')).toHaveValue('Signature');
  await expect(page.getByAltText('Reference: inspiration.png')).toBeVisible();
  await expect(page.getByLabel('Palette color 1 hex code')).toHaveValue('#687c65');
  await page.reload();
  await page.getByRole('tab', { name: 'Event brief' }).click();
  await expect(page.getByAltText('Reference: inspiration.png')).toBeVisible();
  await page.getByRole('tab', { name: 'Design board' }).click();
  await expect(page.getByAltText('Reference: inspiration.png')).toBeVisible();
});

test('the mobile brief preserves its state and honors reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#create');
  await page.getByLabel('Event name').fill('Family gathering');
  await page
    .getByRole('combobox', { name: 'Occasion', exact: true })
    .selectOption('Family gathering');
  await page.getByLabel('Event date').fill('2027-03-12');
  await page.getByRole('button', { name: 'Continue to style' }).click();
  await page.getByRole('button', { name: 'Add a color' }).click();
  await page.getByLabel('Palette color 1 hex code').fill('#aabbcc');
  await page.getByLabel('Exact colors or motif').fill('My own blue');
  await page.getByRole('button', { name: '01 Occasion', exact: true }).click();
  await expect(page.getByLabel('Event name')).toHaveValue('Family gathering');
  await page.getByRole('button', { name: '02 Style', exact: true }).click();
  await expect(page.getByLabel('Palette color 1 hex code')).toHaveValue('#aabbcc');
  const measurements = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    motion: getComputedStyle(document.querySelector('[data-step="1"]')).animationName,
  }));
  expect(measurements).toEqual({ overflow: false, motion: 'none' });
});
