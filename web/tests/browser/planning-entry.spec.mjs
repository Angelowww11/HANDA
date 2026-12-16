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

test('returning from the workspace replays the drawn invitation and public sections stay direct', async ({
  page,
}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem(
      'handa.demo-session.v1',
      JSON.stringify({
        name: 'Motion planner',
        mode: 'demo',
        expiresAt: Date.now() + 3600000,
      }),
    ),
  );
  await page.goto('./#overview');
  await expect(page.locator('.app-shell')).toBeVisible();
  await page.getByRole('link', { name: /Visit the venue website/ }).click();
  const intro = page.getByRole('dialog', { name: 'Welcome to Alberto’s' });
  await expect(intro).toBeVisible();
  await expect(intro.locator('.venue-intro-leaf')).toHaveCount(2);
  await expect(intro.locator('.intro-letter')).toHaveCount(33);
  await expect(page.locator('#site-stage')).toHaveAttribute('inert', '');
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(intro).toHaveCount(0);
  await page.getByRole('link', { name: /EXPLORE THE VENUE/ }).click();
  await expect(page).toHaveURL(/#venue$/);
  await expect(intro).toHaveCount(0);
});

test('the sign-up return link also replays the homepage entrance', async ({ page }) => {
  await page.goto('./#signup?next=create');
  await page.getByRole('link', { name: /Back to Alberto/ }).click();
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto’s' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(page.locator('.venue-hero')).toBeVisible();
});

test('the first workspace arrival uses a staged reveal with readable stationary text', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (
        options.pseudoElement === '::view-transition-new(handa-scene)' &&
        document.documentElement.dataset.slideEffect === 'invitation'
      ) {
        animation.pause();
        animation.currentTime = Number(options.duration) * 0.35;
      }
      return animation;
    };
  });
  await page.goto('./#signin?next=overview');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.locator('.app-shell')).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          getComputedStyle(document.documentElement, '::view-transition-new(handa-scene)').clipPath,
      ),
    )
    .toMatch(/^polygon\(/);
  expect(
    await page.locator('.page-heading h1').evaluate((el) => getComputedStyle(el).transform),
  ).toBe('none');
  await page.screenshot({ path: '../qa/first-workspace-arrival.png' });
  await page.evaluate(() =>
    document.getAnimations().forEach((animation) => {
      if (animation.effect?.pseudoElement?.includes('handa-scene')) animation.finish();
    }),
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.getByRole('heading', { name: 'Beautiful events start here.' })).toBeVisible();
});
