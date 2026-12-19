import { pointAtPhoto } from './orbit-pointer.mjs';
import { test, expect } from '@playwright/test';
const scrollFraction = async (page, selector, f) => {
  await page.locator(selector).evaluate((el, f) => {
    const r = el.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top - innerHeight * f, behavior: 'instant' });
  }, f);
  await page.waitForTimeout(300);
};
const pageErrors = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
};

test('the loaded photograph opens through two doors with a completed loading rail', async ({
  page,
}) => {
  const errors = pageErrors(page);
  await page.goto('./');
  const intro = page.locator('.venue-intro');
  await expect(intro.locator('.venue-intro-door')).toHaveCount(2);
  await expect(intro).toHaveAttribute('data-phase', 'handover', { timeout: 6500 });
  await page.waitForTimeout(220);
  const doors = await intro.locator('.venue-intro-door').evaluateAll((es) =>
    es.map((e) => ({
      x: new DOMMatrix(getComputedStyle(e).transform).m41,
      w: e.getBoundingClientRect().width,
    })),
  );
  expect(doors[0].x).toBeLessThan(-5);
  expect(doors[1].x).toBeGreaterThan(5);
  expect(Math.abs(doors[0].x)).toBeLessThan(doors[0].w * 1.03);
  expect(
    await intro
      .locator('.venue-intro-rail>i')
      .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m11),
  ).toBeCloseTo(1, 2);
  await page.screenshot({ path: '../qa/skill-door-mid.png' });
  await expect(intro).toHaveCount(0, { timeout: 4000 });
  expect(errors).toEqual([]);
});

for (const width of [390, 1440])
  test(`occasion photographs rise and reverse without pulling their captions at ${width}px`, async ({
    page,
  }) => {
    const errors = pageErrors(page);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#occasions');
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page.locator('.venue-occasions').evaluate((e) => Math.abs(e.getBoundingClientRect().top)),
      )
      .toBeLessThan(5);
    const move = async (fraction) => {
      await page.locator('.venue-occasions').evaluate((e, f) => {
        const a = scrollY + e.querySelector('.venue-gallery-intro').getBoundingClientRect().bottom;
        const b = scrollY + e.getBoundingClientRect().bottom - innerHeight;
        scrollTo({ top: a + (b - a) * f, behavior: 'instant' });
      }, fraction);
      await page.waitForTimeout(250);
    };
    const slide = page.locator('.venue-slide').nth(1);
    await move(0.1);
    const y1 = await slide.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
    const text1 = await slide.locator('.venue-slide-copy').boundingBox();
    await move(0.27);
    const y2 = await slide.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
    const text2 = await slide.locator('.venue-slide-copy').boundingBox();
    expect(y2).toBeLessThan(y1 - 40);
    expect(Math.abs(text2.y - text1.y)).toBeLessThan(2);
    await move(0.1);
    expect(
      await slide.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42),
    ).toBeGreaterThan(y2 + 40);
    expect(errors).toEqual([]);
  });

for (const width of [390, 1440])
  test(`the process keeps unreached numbers hidden and gives the full sequence reading space at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    const host = page.locator('.setting-process');
    await expect(host).toHaveAttribute('data-process-ready', '');
    const move = async (f) => {
      await host.evaluate((e, f) => {
        const pinned = e.classList.contains('has-process-pin');
        const box = (pinned ? e.parentElement : e).getBoundingClientRect();
        const start = scrollY + box.top - (pinned ? 0 : innerHeight * 0.72);
        const end = pinned
          ? start + innerHeight * 2.2
          : scrollY + e.getBoundingClientRect().bottom - innerHeight * 0.68;
        scrollTo({ top: start + (end - start) * f, behavior: 'instant' });
      }, f);
      await page.waitForTimeout(180);
    };
    await move(0);
    expect(
      await host
        .locator('.process-number-ink')
        .last()
        .evaluate((e) => Number(getComputedStyle(e).opacity)),
    ).toBe(0);
    if (width === 1440) await expect(host).toHaveClass(/has-process-pin/);
    await move(0.35);
    const halfway = await host
      .locator('.process-path path')
      .first()
      .evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset));
    expect(
      await host
        .locator('.process-number-ink')
        .last()
        .evaluate((e) => Number(getComputedStyle(e).opacity)),
    ).toBe(0);
    await page.screenshot({ path: `../qa/skill-process-${width}.png` });
    await move(1.02);
    await expect(host.locator('[data-reached="true"]')).toHaveCount(6);
    const fits = await host.locator('.process-number-ink').evaluateAll((es) =>
      es.map((e) => {
        const a = e.getBoundingClientRect(),
          b = e.parentElement.getBoundingClientRect();
        return a.top >= b.top - 12 && a.bottom <= b.bottom + 12;
      }),
    );
    expect(fits.every(Boolean)).toBe(true);
    await move(0.15);
    expect(
      await host
        .locator('.process-path path')
        .first()
        .evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset)),
    ).toBeGreaterThan(halfway);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(host).not.toHaveClass(/has-process-pin/);
    await expect(host.locator('.process-number-ink').last()).toHaveCSS('opacity', '1');
  });

for (const width of [390, 1440])
  test(`the invitation has display-sized text with visible rising lines at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#experience');
    await scrollFraction(page, '.venue-statement', 0.82);
    const line = page.locator('.invitation-line>span').first();
    const before = await line.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
    await scrollFraction(page, '.venue-statement', 0.15);
    expect(
      await line.evaluate((e) => Math.abs(new DOMMatrix(getComputedStyle(e).transform).m42)),
    ).toBeLessThan(Math.abs(before));
    expect(
      await page
        .locator('.invitation-lines')
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
    ).toBeGreaterThan(width === 390 ? 40 : 70);
    await page.screenshot({ path: `../qa/skill-invitation-${width}.png` });
  });

test('moodboard photographs unfold into a constellation with captions fixed to their photos', async ({
  page,
}) => {
  const errors = pageErrors(page);
  await page.goto('./#gallery');
  await scrollFraction(page, '.venue-photo-journal', 0.85);
  const card = page.locator('.constellation-card').first();
  const picture = card;
  const beforeReveal = await picture.evaluate((e) => ({
    transform: getComputedStyle(e).transform,
    opacity: Number(getComputedStyle(e).opacity),
  }));
  await scrollFraction(page, '.venue-photo-journal', 0.18);
  await expect
    .poll(() => picture.evaluate((e) => Number(getComputedStyle(e).opacity)))
    .toBeGreaterThan(beforeReveal.opacity);
  expect(await picture.evaluate((e) => getComputedStyle(e).transform)).not.toBe(
    beforeReveal.transform,
  );
  const revealed = await picture.evaluate((e) => ({
    transform: getComputedStyle(e).transform,
    opacity: Number(getComputedStyle(e).opacity),
  }));
  await scrollFraction(page, '.venue-photo-journal', 0.85);
  await expect
    .poll(() => picture.evaluate((e) => Number(getComputedStyle(e).opacity)))
    .toBeLessThan(revealed.opacity);
  expect(await picture.evaluate((e) => getComputedStyle(e).transform)).not.toBe(revealed.transform);
  await scrollFraction(page, '.venue-photo-journal', 0.18);

  await page.locator('.constellation-stage').hover({position:{x:1,y:1}});
  const boxes = await page.locator('.constellation-card').evaluateAll((es) =>
    es.map((e) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width };
    }),
  );
  expect(boxes).toHaveLength(8);
  expect(boxes.every((box) => box.left >= 0 && box.right <= 1440)).toBe(true);
  expect(
    Math.max(...boxes.map((box) => box.width)) - Math.min(...boxes.map((box) => box.width)),
  ).toBeGreaterThan(20);
  const before = await card.boundingBox();
  const caption = await card.locator('.constellation-picture').boundingBox();
  for (let i = 0; i < 4; i++) {
    await page.mouse.move(before.x + before.width * 0.5, before.y + 10);
    await page.mouse.move(before.x + before.width * 0.5, before.y + before.height - 5);
  }
  await page.waitForTimeout(400);
  const after = await card.boundingBox();
  const image = await card.locator('.constellation-picture').boundingBox()
  expect(Math.abs(image.y-after.y-(caption.y-before.y))).toBeLessThan(1)
  expect(image.width).toBeCloseTo(caption.width,0)
  await pointAtPhoto(page,card);
  await expect(page.locator('.venue-lightbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.venue-lightbox')).not.toBeVisible();
  expect(errors).toEqual([]);
});
