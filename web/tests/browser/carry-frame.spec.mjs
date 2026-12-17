import { test, expect } from './auth.fixture.mjs';

async function watchCarry(page) {
  await page.addInitScript(() => {
    window.carriedPhotos = [];
    const start = document.startViewTransition?.bind(document);
    if (start)
      document.startViewTransition = (update) => {
        const outgoing = document.querySelector(
          'img[style*="view-transition-name: carried"]',
        )?.currentSrc;
        const transition = start(update);
        transition.updateCallbackDone.then(() => {
          window.carriedPhotos.push({
            outgoing,
            incoming: document.querySelector('img[style*="view-transition-name: carried"]')
              ?.currentSrc,
          });
        });
        return transition;
      };
  });
}

test('a selected photograph carries through sign-in and the brief without cover layers', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await watchCarry(page);
  await page.goto('./#occasions');
  await page.getByRole('button', { name: 'Show debuts', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Show debuts', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.waitForTimeout(900);
  const debut = page.getByRole('article', { name: '2 of 4: Debuts' });
  await debut.getByRole('button', { name: 'Plan this occasion' }).click();
  await expect(page.locator('.venue-auth-image img')).toHaveAttribute(
    'src',
    './images/occasion-debut.webp',
  );
  await page.waitForTimeout(350);
  await page.screenshot({ path: '../qa/carry-shared-frame.png' });
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  const carries = await page.evaluate(() => window.carriedPhotos);
  expect(
    carries.some(
      (pair) =>
        pair.outgoing?.includes('occasion-debut') && pair.incoming?.includes('occasion-debut'),
    ),
  ).toBe(true);
  await expect(
    page.locator('[class*="shockwave"], [class*="motion-curtain"], .carried-photograph'),
  ).toHaveCount(0);
  await expect(page.locator('h1')).toBeFocused();
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.locator('.create-photo-strip [aria-pressed="true"]')).toHaveAttribute(
    'aria-label',
    'Choose Debut',
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await page.screenshot({ path: '../qa/carry-carried-occasion.png' });
  expect(errors).toEqual([]);
});

test('route history restores the previous route and its scroll position', async ({ page }) => {
  await page.goto('./#events');
  await page.locator('.celebration').last().scrollIntoViewIfNeeded();
  const position = await page.evaluate(() => scrollY);
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'Design studio', exact: true })
    .click();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(position, -1);
  await page.goForward();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
});

test('navigation keeps working without the View Transitions API', async ({ page }) => {
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
  });
  await page.goto('./#overview');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await nav.getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.locator('.carried-photograph')).toHaveCount(0);
});

test('the fallback photograph reaches its smaller destination before removal', async ({ page }) => {
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
    window.fallbackLandings = [];
    const remove = Element.prototype.remove;
    Element.prototype.remove = function () {
      if (this.isConnected && this.matches('.carried-photograph')) {
        const target = document.querySelector('.venue-auth-image img');
        if (target) {
          const box = (element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            return { x, y, width, height };
          };
          window.fallbackLandings.push({ image: box(this), target: box(target) });
        }
      }
      return remove.call(this);
    };
  });
  await page.goto('./#occasions');
  await page.getByRole('button', { name: 'Show debuts', exact: true }).click();
  await page.waitForTimeout(900);
  await page
    .getByRole('article', { name: '2 of 4: Debuts' })
    .getByRole('button', { name: 'Plan this occasion' })
    .click();
  await expect(page.locator('.venue-auth-image img')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  const landings = await page.evaluate(() => window.fallbackLandings);
  expect(landings).toHaveLength(1);
  for (const key of ['x', 'y', 'width', 'height']) {
    expect(Math.abs(landings[0].image[key] - landings[0].target[key])).toBeLessThan(2);
  }
  await expect(page.locator('.carried-photograph')).toHaveCount(0);
});

test('newer history navigation interrupts the fallback photograph without an overlay', async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
    document.addEventListener('handa:motion-enter', () => {
      if (document.querySelector('.venue-auth-image')) {
        window.fallbackInterrupted = Boolean(document.querySelector('.carried-photograph'));
        setTimeout(() => history.back(), 60);
      }
    });
  });
  await page.goto('./#occasions');
  await page.getByRole('button', { name: 'Show debuts', exact: true }).click();
  await page.waitForTimeout(900);
  await page
    .getByRole('article', { name: '2 of 4: Debuts' })
    .getByRole('button', { name: 'Plan this occasion' })
    .click();
  await expect.poll(() => page.evaluate(() => window.fallbackInterrupted)).toBe(true);
  await expect(page).toHaveURL(/#occasions$/);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.locator('.carried-photograph')).toHaveCount(0);
  await expect(page.locator('.venue-auth-image')).toHaveCount(0);
});

test('Back and Forward carry the chosen photograph between its restored card and profile', async ({
  page,
}) => {
  await watchCarry(page);
  await page.goto('./#occasions');
  await page.getByRole('button', { name: 'Show debuts', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Show debuts', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.waitForTimeout(900);
  const card = page.getByRole('article', { name: '2 of 4: Debuts' });
  await card.getByRole('button', { name: 'Plan this occasion' }).click();
  await expect(page.locator('.venue-auth-image img')).toHaveAttribute(
    'src',
    './images/occasion-debut.webp',
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await page.goBack();
  await expect(card).toBeInViewport();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect.poll(() => page.evaluate(() => window.carriedPhotos.length)).toBe(2);
  const reverse = await page.evaluate(() => window.carriedPhotos.at(-1));
  expect(reverse.outgoing).toContain('occasion-debut');
  expect(reverse.incoming).toContain('occasion-debut');
  await page.goForward();
  await expect(page.locator('.venue-auth-image img')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect.poll(() => page.evaluate(() => window.carriedPhotos.length)).toBe(3);
  const forward = await page.evaluate(() => window.carriedPhotos.at(-1));
  expect(forward.outgoing).toContain('occasion-debut');
  expect(forward.incoming).toContain('occasion-debut');
});
