import { test, expect } from '@playwright/test';

for (const existing of [false, true]) {
  test(`planning an occasion shows the profile before the brief (${existing ? 'existing' : 'new'} session)`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (existing)
      await page.addInitScript(() =>
        sessionStorage.setItem(
          'handa.demo-session.v1',
          JSON.stringify({
            name: 'Returning planner',
            mode: 'demo',
            expiresAt: Date.now() + 3600000,
          }),
        ),
      );
    await page.goto('./#gallery');
    await page.getByRole('button', { name: 'View debuts inspiration' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Plan this occasion' }).click();
    await expect(page).toHaveURL(/#signup\?next=create$/);
    await expect(page.getByText('YOUR PLANNING PROFILE')).toBeVisible();
    await expect(page.locator('.page-create')).toHaveCount(0);
    if (existing)
      await expect(page.getByLabel('What should we call you?')).toHaveValue('Returning planner');
    await page.getByRole('button', { name: 'Continue with demo account' }).click();
    await expect(page.locator('.page-create')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Occasion', exact: true })).toHaveValue(
      'Debut',
    );
  });
}

test('returning from the workspace keeps the completed public page and section links stay direct', async ({
  page,
}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem(
      'handa.demo-session.v1',
      JSON.stringify({ name: 'Motion planner', mode: 'demo', expiresAt: Date.now() + 3600000 }),
    ),
  );
  await page.goto('./#overview');
  await expect(page.locator('.app-shell')).toBeVisible();
  await page.getByRole('link', { name: /Visit the venue website/ }).click();
  await expect(page.locator('.venue-hero')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto�s' })).toHaveCount(0);
  await expect(page.locator('#site-stage')).not.toHaveAttribute('inert', '');
  await page.getByRole('link', { name: /EXPLORE THE VENUE/ }).click();
  await expect(page).toHaveURL(/#venue$/);
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto�s' })).toHaveCount(0);
});

test('the sign-up return link opens the homepage directly', async ({ page }) => {
  await page.goto('./#signup?next=create');
  await page.getByRole('link', { name: /Back to Alberto/ }).click();
  await expect(page.locator('.venue-hero')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto�s' })).toHaveCount(0);
});

test('the first workspace arrival leaves no cover and focuses the new heading', async ({
  page,
}) => {
  await page.goto('./#signin?next=overview');
  await page.getByRole('button', { name: 'Continue with demo account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Beautiful events start here.' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.getByRole('heading', { name: 'Beautiful events start here.' })).toBeFocused();
  await expect(page.locator('.route-curtain,.shockwave-cover')).toHaveCount(0);
  await page.screenshot({ path: '../qa/first-workspace-arrival.png' });
});
