import { test, expect } from '@playwright/test';

const settledHome = async (page) => {
  await page.goto('./');
  await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 6500 });
  await page.evaluate(() => document.fonts.ready);
};

test('the restored invitation finishes its drawn rail and replays on a fresh homepage', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('./');
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto’s' })).toBeVisible();
  await expect(page.locator('.intro-plate,.intro-chair')).toHaveCount(0);
  await page.waitForTimeout(1200);
  expect(
    await page
      .locator('.intro-thread-ink')
      .evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset)),
  ).toBeGreaterThan(0.05);
  await page.screenshot({ path: '../qa/stage1-invitation.png' });
  await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 6500 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Welcome to Alberto’s' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 2500 });
  await page.goto('./#venue');
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const width of [390, 1440]) {
  test(`the restored venue photographs and type reverse with scrolling at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    const place = async (selector, f) => {
      await page
        .locator(selector)
        .first()
        .evaluate(
          (e, f) =>
            scrollTo({
              top: scrollY + e.getBoundingClientRect().top - innerHeight * f,
              behavior: 'instant',
            }),
          f,
        );
      await page.waitForTimeout(350);
    };
    const photo = page.locator('.venue-portrait .event-photo');
    await place('.venue-portrait', 0.9);
    const first = await photo.evaluate((e) => ({
      opacity: parseFloat(getComputedStyle(e).opacity),
      x: new DOMMatrix(getComputedStyle(e).transform).m41,
    }));
    await place('.venue-portrait', 0.12);
    const last = await photo.evaluate((e) => ({
      opacity: parseFloat(getComputedStyle(e).opacity),
      x: new DOMMatrix(getComputedStyle(e).transform).m41,
    }));
    expect(last.opacity).toBeGreaterThan(first.opacity);
    expect(Math.abs(last.x)).toBeLessThan(Math.abs(first.x));
    await place('.venue-portrait', 0.9);
    expect(await photo.evaluate((e) => parseFloat(getComputedStyle(e).opacity))).toBeLessThan(
      last.opacity,
    );
    await expect(photo).toHaveCSS('clip-path', 'none');
    await place('.venue-kinetic-title', 0.7);
    const track = page.locator('.manifesto-type-track').first();
    const x = await track.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
    await place('.venue-kinetic-title', 0.1);
    expect(await track.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41)).not.toBe(
      x,
    );
    await expect(page.locator('.manifesto-outline').first()).toBeVisible();
    await page.screenshot({ path: `../qa/stage1-venue-${width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    expect(errors).toEqual([]);
  });
}

test('the four occasion photographs uncover reversibly and keep their planning controls', async ({
  page,
}) => {
  await page.goto('./#occasions');
  await page.evaluate(() => document.fonts.ready);
  const stage = page.locator('.venue-gallery-stage');
  await expect(stage).toHaveClass(/is-pinned/);
  const section = page.locator('.venue-occasions');
  const move = async (fraction) => {
    await section.evaluate((e, f) => {
      const intro = e.querySelector('.venue-gallery-intro');
      const start = scrollY + intro.getBoundingClientRect().bottom;
      const end = scrollY + e.getBoundingClientRect().bottom - innerHeight;
      scrollTo({ top: start + (end - start) * f, behavior: 'instant' });
    }, fraction);
    await page.waitForTimeout(350);
  };
  await move(0.1);
  const slide = page.locator('.venue-slide').nth(1);
  const a = await slide.evaluate((e) => parseFloat(getComputedStyle(e).opacity));
  await move(0.3);
  const b = await slide.evaluate((e) => parseFloat(getComputedStyle(e).opacity));
  expect(b).toBeGreaterThan(a);
  await move(0.1);
  expect(await slide.evaluate((e) => parseFloat(getComputedStyle(e).opacity))).toBeLessThan(b);
  await expect(page.getByRole('button', { name: 'Plan this occasion' })).toHaveCount(4);
  for (let index = 1; index < 4; index++) {
    for (const phase of [0.25, 0.75]) {
      await move((index - 1 + 0.07 + 0.86 * phase) / 3);
      const pair = await page
        .locator('.venue-slide-copy')
        .evaluateAll(
          (copies, index) =>
            copies
              .slice(index - 1, index + 1)
              .map((copy) => ({
                opacity: parseFloat(getComputedStyle(copy).opacity),
                transform: getComputedStyle(copy).transform,
              })),
          index,
        );
      expect(pair.every((copy) => copy.transform === 'none')).toBe(true);
      expect(pair.filter((copy) => copy.opacity > 0.01).length).toBeLessThanOrEqual(1);
    }
  }
  await page.screenshot({ path: '../qa/stage1-occasions.png' });
});

test('the footer decodes in fixed slots and reduced motion keeps all copy available', async ({
  page,
}) => {
  await page.goto('./#contact');
  const footer = page.locator('.venue-signature');
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toHaveAttribute('data-decoding', '');
  await expect(footer).not.toHaveAttribute('data-decoding', '', { timeout: 4000 });
  await footer.focus();
  await expect(footer).toHaveAttribute('data-decoding', '');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(footer).not.toHaveAttribute('data-decoding', '');
  await page.goto('./');
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.venue-gallery-stage')).not.toHaveClass(/is-pinned/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
