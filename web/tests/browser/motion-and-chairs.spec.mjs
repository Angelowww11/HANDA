import { test, expect } from './auth.fixture.mjs';

async function observeSlides(page) {
  await page.addInitScript(() => {
    window.observedSlides = [];
    window.observedSwaps = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (
        this.matches(
          '.studio-panels, .wizard-fields, .catalog-content, .analytics-panels, .product-grid',
        )
      ) {
        window.observedSwaps.push({
          target: [...this.classList].find((name) =>
            [
              'studio-panels',
              'wizard-fields',
              'catalog-content',
              'analytics-panels',
              'product-grid',
            ].includes(name),
          ),
          frames,
          duration: options.duration,
        });
      }
      return animation;
    };
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (...args) => {
      const transition = start(...args);
      transition.ready
        .then(() => {
          window.observedSlides.push({
            direction: document.documentElement.dataset.slideDirection,
            effect: document.documentElement.dataset.slideEffect,
            kind: document.documentElement.dataset.slideKind,
            floorFallback: document
              .getElementById('main-content')
              ?.innerText.includes('Opening the floor plan'),
            animations: document
              .getAnimations()
              .filter((a) => a.effect?.pseudoElement?.includes('handa-surface'))
              .map((a) => ({
                pseudo: a.effect.pseudoElement,
                name: a.animationName,
                duration: a.effect.getTiming().duration,
                delay: a.effect.getTiming().delay,
                opacities: a.effect.getKeyframes().map((frame) => frame.opacity),
                transforms: a.effect.getKeyframes().map((frame) => frame.transform),
                clips: a.effect.getKeyframes().map((frame) => frame.clipPath),
              })),
          });
        })
        .catch(() => {});
      return transition;
    };
  });
}

async function expectSwap(page, action, target) {
  const count = await page.evaluate(() => window.observedSwaps.length);
  const viewCount = await page.evaluate(() => window.observedSlides.length);
  await action();
  await expect
    .poll(() => page.evaluate(() => window.observedSwaps.length))
    .toBeGreaterThan(count + 1);
  const animations = await page.evaluate(
    (start) => window.observedSwaps.slice(start, start + 2),
    count,
  );
  expect(animations.map((entry) => entry.target)).toEqual([target, target]);
  expect(animations.map((entry) => entry.duration)).toEqual([125, 230]);
  expect(animations.every((entry) => entry.frames.every((frame) => !frame.transform))).toBe(true);
  expect(await page.evaluate(() => window.observedSlides.length)).toBe(viewCount);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
}

async function expectSlide(page, action, direction = 'forward', effect = 'gallery') {
  const count = await page.evaluate(() => window.observedSlides.length);
  await action();
  await expect.poll(() => page.evaluate(() => window.observedSlides.length)).toBeGreaterThan(count);
  const entry = await page.evaluate(() => window.observedSlides.at(-1));
  expect(entry.direction).toBe(direction);
  expect(entry.effect).toBe(effect);
  if (effect === 'unfold') expect(entry.floorFallback).toBe(false);
  const outgoing = entry.animations.find(
    (a) => a.pseudo === '::view-transition-old(handa-surface)',
  );
  const incoming = entry.animations.find(
    (a) => a.pseudo === '::view-transition-new(handa-surface)',
  );
  expect(outgoing.name).toContain(effect + '-out');
  expect(incoming.name).toContain(effect + '-in');
  expect(outgoing.duration).toBeGreaterThanOrEqual(180);
  expect(incoming.duration).toBeGreaterThanOrEqual(340);
  expect(outgoing.duration).toBeLessThan(incoming.duration);
  if (entry.kind === 'page') {
    expect(incoming.delay).toBeGreaterThanOrEqual(outgoing.duration);
    expect(Number(outgoing.opacities.at(-1))).toBe(0);
  }
  if (effect === 'gallery') {
    expect(outgoing.transforms.join(' ')).toContain(direction === 'back' ? '18%' : '-18%');
    expect(incoming.transforms.join(' ')).toContain(direction === 'back' ? '-42%' : '42%');
  }
  if (effect === 'invitation' || effect === 'unfold') {
    expect(
      incoming.clips.some((value) => value?.includes(effect === 'unfold' ? '50%' : '100%')),
    ).toBe(true);
  }
  if (effect === 'folio') expect(incoming.transforms.join(' ')).toMatch(/translate.*50px/);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
}

test('page navigation slides both views, reverses for Back, and handles rapid navigation', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await observeSlides(page);
  await page.goto('./#overview');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expectSlide(page, () =>
    nav.getByRole('button', { name: 'My events 3', exact: true }).click(),
  );
  await expectSlide(
    page,
    () => nav.getByRole('button', { name: 'Design studio', exact: true }).click(),
    'forward',
    'unfold',
  );
  await expectSlide(page, () => page.goBack(), 'back');
  await expect(page.getByRole('heading', { name: 'Your celebrations, together.' })).toBeVisible();
  await expectSlide(page, () => page.goBack(), 'back');
  await expect(page.getByRole('heading', { name: 'Beautiful events start here.' })).toBeVisible();
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('.nav-item')];
    for (const name of ['Quotations', 'Overview', 'Payments'])
      buttons.find((b) => b.textContent === name)?.click();
  });
  await expect(page.locator('main')).toHaveClass(/page-payments/);
  await expect(page).toHaveURL(/#payments$/);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  expect(await page.locator('[data-slide-owner]').count()).toBe(0);
  expect(errors).toEqual([]);
});

test('text panels change without overlapping, while pages keep varied effects', async ({
  page,
}) => {
  await observeSlides(page);
  await page.goto('./#studio');
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await page.getByRole('button', { name: 'Measure', exact: true }).click();
  await expectSwap(
    page,
    () => page.getByRole('tab', { name: 'Design board' }).click(),
    'studio-panels',
  );
  await expectSwap(
    page,
    () => page.getByRole('tab', { name: 'Floor plan' }).click(),
    'studio-panels',
  );
  await expect(page.getByRole('button', { name: 'Measure', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Round dining set', exact: true }).click();
  await expectSwap(
    page,
    () => page.getByRole('button', { name: 'All items', exact: true }).click(),
    'catalog-content',
  );
  await expectSwap(
    page,
    () =>
      page
        .getByRole('dialog')
        .getByRole('button', { name: /Chiavari chair/ })
        .click(),
    'catalog-content',
  );
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'Overview', exact: true })
    .click();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expectSlide(page, () => page.getByRole('button', { name: 'Next celebration' }).click());
  await expectSlide(
    page,
    () => page.getByRole('button', { name: 'Create an event', exact: true }).click(),
    'forward',
    'invitation',
  );
  await page.getByLabel('Event name').fill('Our celebration');
  await page.getByLabel('Event date').fill('2027-08-12');
  await expectSwap(
    page,
    () => page.getByRole('button', { name: 'Continue to style' }).click(),
    'wizard-fields',
  );
  await expectSwap(
    page,
    () => page.getByRole('button', { name: '01 Occasion', exact: true }).click(),
    'wizard-fields',
  );
  await expectSlide(
    page,
    () => page.getByRole('button', { name: /Owner workspace Switch demo role/ }).click(),
    'forward',
    'dissolve',
  );
  await expectSwap(
    page,
    () => page.getByRole('button', { name: 'Cost scenario', exact: true }).click(),
    'analytics-panels',
  );
});

test('reduced motion and older browsers keep navigation and the canvas usable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
  });
  await page.goto('./#overview');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'Design studio', exact: true })
    .click();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('tab', { name: 'Design board' }).click();
  await page.getByRole('tab', { name: 'Floor plan' }).click();
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    running: document.getAnimations().some((a) => a.playState === 'running'),
    marked: !!document.querySelector('[data-slide-owner]'),
  }));
  expect(state).toEqual({ overflow: false, running: false, marked: false });
});

async function colorPixels(canvas, hex) {
  return canvas.evaluate((node, color) => {
    const rgb = color
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16));
    const pixels = node.getContext('2d').getImageData(0, 0, node.width, node.height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (
        rgb.every((value, channel) => Math.abs(pixels[i + channel] - value) < 3) &&
        pixels[i + 3] > 250
      )
        count++;
    }
    return count;
  }, hex);
}

test('chair frame and cushion colors render, duplicate, undo, save, and reload independently of linen', async ({
  page,
}) => {
  await page.goto('./#studio');
  await page.getByRole('button', { name: 'Round dining set', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Chair frame color hex code').fill('#456789');
  await dialog.getByLabel('Chair cushion color hex code').fill('#efcdb2');
  const preview = dialog.locator('.product-plate canvas');
  expect(await colorPixels(preview, '#456789')).toBeGreaterThan(25);
  expect(await colorPixels(preview, '#efcdb2')).toBeGreaterThan(25);
  await page.getByRole('button', { name: /Add to floor plan/ }).click();
  const selection = page.locator('.selection-sheet');
  await selection.getByLabel('Custom fabric color hex code').fill('#678a45');
  await expect(selection.getByLabel('Chair frame color hex code')).toHaveValue('#456789');
  await selection.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(selection.getByLabel('Chair frame color hex code')).toHaveValue('#456789');
  await expect(selection.getByLabel('Chair cushion color hex code')).toHaveValue('#efcdb2');
  await selection.getByRole('button', { name: 'Black chairs', exact: true }).click();
  await page.getByRole('button', { name: 'Undo placement' }).click();
  await expect(selection.getByLabel('Chair frame color hex code')).toHaveValue('#456789');
  await page.getByRole('button', { name: 'Save layout', exact: true }).click();
  const colors = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    return state.events
      .find((event) => event.id === state.selectedId)
      .placements.filter((p) => p.chairColor === '#456789');
  });
  expect(colors).toHaveLength(2);
  expect(colors.every((p) => p.cushionColor === '#efcdb2' && p.customColor === '#678a45')).toBe(
    true,
  );
  await page.reload();
  await page.locator('.work-details summary').filter({ hasText: 'Placed items & layers' }).click();
  await page.locator('.placement-rows button').first().click();
  await expect(selection.getByLabel('Chair frame color hex code')).toHaveValue('#456789');
  await expect(selection.getByLabel('Chair cushion color hex code')).toHaveValue('#efcdb2');
  expect(await colorPixels(page.locator('.room-canvas canvas').first(), '#456789')).toBeGreaterThan(
    10,
  );
  expect(await colorPixels(page.locator('.room-canvas canvas').first(), '#efcdb2')).toBeGreaterThan(
    10,
  );
});

test('a customer can set individual chair colors on mobile without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#studio');
  await page.getByRole('button', { name: 'Add items', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Chiavari chair/ })
    .click();
  await page.getByRole('button', { name: 'Walnut chairs', exact: true }).click();
  await page.getByLabel('Chair cushion color hex code').fill('#d09db1');
  await page.getByRole('button', { name: /Add to floor plan/ }).click();
  await expect(
    page.locator('.selection-sheet').getByLabel('Chair frame color hex code'),
  ).toHaveValue('#73543d');
  await expect(
    page.locator('.selection-sheet').getByLabel('Chair cushion color hex code'),
  ).toHaveValue('#d09db1');
  await page.getByRole('button', { name: 'Save layout', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
