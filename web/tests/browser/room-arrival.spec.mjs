import { test, expect } from './auth.fixture.mjs';

for (const fallback of [false, true]) {
  test('sign-in opens the brief and Studio without a photo overlay, fallback ' + fallback, async ({ page }) => {
    await page.addInitScript((fallback) => {
      if (fallback) document.startViewTransition = undefined;
      window.overlays = [];
      const sample = () => {
        if (document.querySelector('.app-shell')) {
          const overlay = document.querySelector('.carried-photograph, .room-arrival, [style*="view-transition-name: carried"]');
          if (overlay) window.overlays.push(overlay.className);
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    }, fallback);
    await page.goto('./#signin?next=create');
    await page.getByRole('button', { name: 'Continue with demo account' }).click();
    await expect(page.locator('.create-photo-strip')).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
    await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
    await expect(page.getByRole('button', {name: 'Measure', exact: true})).toBeEnabled();
    expect(await page.evaluate(() => window.overlays)).toEqual([]);
  });
}

test('the canvas is ready immediately and stays mounted between tabs',async({page})=>{
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await page.locator('.room-canvas canvas').first().evaluate(node=>node.dataset.instance='original');
  await page.getByRole('tab',{name:'Event brief',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Event brief',exact:true})).toHaveAttribute('aria-selected','true');
  await page.getByRole('tab',{name:'Floor plan',exact:true}).click();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await expect(page.locator('.room-canvas canvas').first()).toHaveAttribute('data-instance','original');
});

test('a route exit skips the room photograph and newer navigation keeps priority',async({page})=>{
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  await nav.getByRole('button',{name:'My events 3',exact:true}).click();
  await expect(page.locator('.room-arrival[data-arrival-state=leaving]')).toHaveCount(0);
  await nav.getByRole('button',{name:'Quotations',exact:true}).click();
  await expect(page.locator('.page-quotes')).toBeVisible();
  await expect(page).toHaveURL(/#quotes$/);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state','running');
});

test('reduced motion skips room tilt and item travel',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await expect(page.locator('.room-arrival-photo')).toHaveCount(0);
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
});

test('a failed room photograph releases the measured editor',async({page})=>{
  await page.route('**/images/wedding-*.webp',route=>route.abort());
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.getByRole('button',{name:'Measure',exact:true})).toBeEnabled();
});
