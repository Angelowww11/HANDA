import { test, expect } from './auth.fixture.mjs';
test.setTimeout(30000);
for (const width of [1440, 390])
  test(`brief answers and the active step survive refresh at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    if (width === 390) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#create');
    await page.getByLabel('Event name', { exact: true }).fill('The saved celebration');
    await page.getByRole('combobox', { name: 'Occasion', exact: true }).selectOption('Debut');
    await page.getByLabel('Event date', { exact: true }).fill('2027-05-21');
    await page.getByLabel('Estimated guests', { exact: true }).fill('125');
    await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
    await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
    await page.getByLabel('Exact colors or motif', { exact: true }).fill('My forest colours');
    await page
      .getByLabel('What would you like in the setup?', { exact: true })
      .fill('Keep an open aisle and warm linen.');
    await page.getByRole('button', { name: 'Continue to venue', exact: true }).click();
    await expect(
      page.getByRole('progressbar', { name: 'Event creation progress' }),
    ).toHaveAttribute('aria-valuenow', '3');
    await page.reload();
    await expect(
      page.getByRole('progressbar', { name: 'Event creation progress' }),
    ).toHaveAttribute('aria-valuenow', '3');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByLabel('Exact colors or motif', { exact: true })).toHaveValue(
      'My forest colours',
    );
    await expect(page.getByLabel('What would you like in the setup?', { exact: true })).toHaveValue(
      'Keep an open aisle and warm linen.',
    );
    await page.getByRole('button', { name: '01 Occasion', exact: true }).click();
    await expect(page.getByLabel('Event name', { exact: true })).toHaveValue(
      'The saved celebration',
    );
    await expect(page.getByRole('combobox', { name: 'Occasion', exact: true })).toHaveValue(
      'Debut',
    );
    await expect(page.getByLabel('Estimated guests', { exact: true })).toHaveValue('125');
    await expect(page.getByLabel('Event date', { exact: true })).toHaveValue('2027-05-21');
  });
test('a zero guest field and empty date retain the same draft after refresh', async ({ page }) => {
  await page.goto('./#create');
  await page.getByLabel('Event name', { exact: true }).fill('');
  await page.getByLabel('Estimated guests', { exact: true }).fill('0');
  const id = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('handa.brief-form.v2.demo.new')).draft.id);
  const before = await id();
  await page.reload();
  await expect(page.getByLabel('Event name', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Estimated guests', { exact: true })).toHaveValue('0');
  await expect(page.getByLabel('Event date', { exact: true })).toHaveValue('');
  expect(await id()).toBe(before);
});
