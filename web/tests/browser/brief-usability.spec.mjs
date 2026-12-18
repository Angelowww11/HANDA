import { test, expect } from './auth.fixture.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });

async function startBrief(page) {
  await page.goto('./#create');
  await button(page, 'Choose Corporate').click();
  await expect(page.getByRole('combobox', { name: 'Occasion', exact: true })).toHaveValue('Corporate');
  await page.getByLabel('Event name', { exact: true }).fill('Team anniversary');
  await page.getByLabel('Event date', { exact: true }).fill('2027-10-05');
}

for (const width of [320, 390, 920, 1440]) {
  test(`the brief fits and returns to review after a correction at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    if (width < 400) await page.emulateMedia({ reducedMotion: 'reduce' });
    await startBrief(page);
    await expect(page.locator('.create-photo-strip button')).toHaveCount(5);
    const options = page.locator(
      '.create-photo-strip button span, .package-options button, .wizard-progress button',
    );
    expect(
      await options.evaluateAll((nodes) =>
        nodes
          .filter((node) => node.scrollWidth > node.clientWidth + 1)
          .map((node) => node.textContent),
      ),
    ).toEqual([]);
    await button(page, 'Continue to style').click();
    await button(page, 'Forest & gold').click();
    await page.getByLabel('Other event details').fill('Place the stage near the entrance.');
    await button(page, 'Continue to venue').click();
    await page.getByLabel('How will you use the venue?').fill('Award ceremony');
    await button(page, 'Continue to inspiration').click();
    const picker = page.locator('.inspiration-picker');
    const concept = page.locator('.ai-event-placeholder');
    await expect(picker).toBeVisible();
    expect((await picker.boundingBox()).y).toBeLessThan((await concept.boundingBox()).y);
    await button(page, 'Continue to contact').click();
    await page.getByLabel('Contact name', { exact: true }).fill('Ari');
    await page.getByLabel('Email address', { exact: true }).fill('ari@example.com');
    await page.getByLabel('Preferred contact method').selectOption('Email');
    await page.getByLabel('I understand that this prototype saves my event').check();
    await button(page, 'Continue to review').click();
    const review = page.locator('.review-section');
    for (const detail of [
      'Corporate',
      'Award ceremony',
      'No floor plan added',
      'Place the stage near the entrance.',
      '#355744',
      'Email',
    ]) {
      await expect(review).toContainText(detail);
    }
    await button(page, 'Edit style').click();
    const theme = page.getByLabel('Exact colors or motif');
    await theme.fill('');
    await button(page, 'Return to review').click();
    await expect(theme).toBeFocused();
    await theme.fill('Sage and gold');
    await button(page, 'Return to review').click();
    await expect(review).toContainText('Sage and gold');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test('the layout button takes keyboard focus to the editor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startBrief(page);
  await button(page, 'Continue to style').click();
  await button(page, 'Rose & mauve').click();
  await button(page, 'Continue to venue').click();
  await button(page, 'Design my layout').press('Enter');
  const editor = page.getByRole('region', { name: 'Floor plan editor' });
  await expect(editor).toBeFocused();
  await expect(editor.locator('.room-canvas canvas').first()).toBeVisible();
  await button(page, 'Go to my layout').click();
  await expect(editor).toBeFocused();
  await expect(editor).toBeInViewport();
});

