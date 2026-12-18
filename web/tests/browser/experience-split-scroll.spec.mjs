import { test, expect } from '@playwright/test';

async function openScene(page, width, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto('./#experience');
  await page.evaluate(() => document.fonts.ready);
  const scene = page.locator('.venue-experience');
  await expect(scene).toHaveAttribute('data-experience-mode', width >= 768 ? 'split' : 'stack');
  await expect
    .poll(() => scene.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
    .toBeLessThan(3);
  const move = async (progress) => {
    await scene.evaluate((el, fraction) => {
      const top = scrollY + el.getBoundingClientRect().top;
      const desktop = el.dataset.experienceMode === 'split';
      const stage = el.querySelector('.venue-experience-stage');
      const start = desktop ? top : top - innerHeight * 0.92;
      const range = desktop ? el.offsetHeight - stage.offsetHeight : innerHeight * 0.84;
      scrollTo({ top: start + range * fraction, behavior: 'instant' });
    }, progress);
    await expect
      .poll(() => scene.evaluate((el) => Number(el.dataset.experienceReveal)))
      .toBeCloseTo(progress, 2);
  };
  const pose = () =>
    scene.evaluate((el) => {
      const words = [...el.querySelectorAll('.venue-experience-word')].map((word) => {
        const box = word.getBoundingClientRect();
        const matrix = new DOMMatrix(getComputedStyle(word).transform);
        return {
          x: box.x,
          y: box.y,
          width: box.width,
          right: box.right,
          bottom: box.bottom,
          tx: matrix.m41,
          ty: matrix.m42,
          rotation: matrix.b,
          opacity: Number(getComputedStyle(word).opacity),
        };
      });
      const list = el.querySelector('.venue-experience-list');
      const action = el.querySelector('.venue-experience-action');
      const stage = el.querySelector('.venue-experience-stage').getBoundingClientRect();
      return {
        words,
        stageTop: stage.top,
        stageCentre: stage.x + stage.width / 2,
        stageHeight: stage.height,
        hostHeight: el.offsetHeight,
        listY: new DOMMatrix(getComputedStyle(list).transform).m42,
        listOpacity: Number(getComputedStyle(list).opacity),
        actionOpacity: Number(getComputedStyle(action).opacity),
        width: innerWidth,
      };
    });
  return { scene, move, pose };
}

for (const width of [1440, 768]) {
  test(`YOUR WAY opens horizontally around rising choices and reverses at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const { scene, move, pose } = await openScene(page, width);
    await move(0);
    const joined = await pose();
    expect(joined.hostHeight / joined.stageHeight).toBeCloseTo(2.8, 1);
    expect(Math.abs(joined.words[0].y - joined.words[1].y)).toBeLessThan(1);
    expect(joined.words[1].x - joined.words[0].right).toBeGreaterThan(10);
    expect(joined.words[1].x - joined.words[0].right).toBeLessThan(31);
    expect(
      Math.abs((joined.words[0].x + joined.words[1].right) / 2 - joined.stageCentre),
    ).toBeLessThan(1);
    expect(joined.listOpacity).toBe(0);
    expect(joined.actionOpacity).toBe(0);
    if (width === 1440) await page.screenshot({ path: '../qa/experience-capezzone-joined.png' });

    await move(0.45);
    const middle = await pose();
    expect(Math.abs(middle.stageTop)).toBeLessThan(2);
    expect(middle.words[0].x).toBeLessThan(joined.words[0].x - 30);
    expect(middle.words[1].x).toBeGreaterThan(joined.words[1].x + 30);
    expect(Math.abs(middle.words[0].y - middle.words[1].y)).toBeLessThan(1);
    expect(middle.listY).toBeGreaterThan(0);
    expect(middle.listY).toBeLessThan(joined.listY);
    expect(middle.listOpacity).toBeGreaterThan(0);
    expect(middle.listOpacity).toBeLessThan(1);
    expect(middle.actionOpacity).toBe(0);
    if (width === 1440) await page.screenshot({ path: '../qa/experience-capezzone-middle.png' });

    await move(1);
    const settled = await pose();
    expect(Math.abs(settled.stageTop)).toBeLessThan(2);
    expect(
      settled.words.every(
        (word) =>
          Math.abs(word.tx) < 0.1 && Math.abs(word.ty) < 0.1 && Math.abs(word.rotation) < 0.001,
      ),
    ).toBe(true);
    expect(settled.listY).toBeLessThan(0.1);
    expect(settled.listOpacity).toBe(1);
    expect(settled.actionOpacity).toBe(1);
    await expect(
      page.getByRole('link', { name: 'Begin your event', exact: true }),
    ).toBeInViewport();
    if (width === 1440) await page.screenshot({ path: '../qa/experience-capezzone-final.png' });
    await move(0);
    const reversed = await pose();
    expect(reversed.words[0].x).toBeCloseTo(joined.words[0].x, 0);
    expect(reversed.words[1].x).toBeCloseTo(joined.words[1].x, 0);
    expect(reversed.listOpacity).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    expect(errors).toEqual([]);
  });
}

test('the phone separates stacked words during arrival without a pinned scroll area', async ({
  page,
}) => {
  const { scene, move, pose } = await openScene(page, 390, 844);
  await move(0);
  const joined = await pose();
  expect(joined.hostHeight).toBeCloseTo(joined.stageHeight, 0);
  expect(joined.words.every((word) => Math.abs(word.tx) < 0.1)).toBe(true);
  expect(joined.listOpacity).toBe(0);
  await move(0.55);
  const middle = await pose();
  expect(middle.words[0].ty).toBeLessThan(joined.words[0].ty);
  expect(middle.words[1].ty).toBeGreaterThan(joined.words[1].ty);
  expect(middle.stageTop).toBeGreaterThan(10);
  await move(1);
  const settled = await pose();
  expect(settled.listOpacity).toBe(1);
  expect(settled.listY).toBeLessThan(0.1);
  await page.screenshot({ path: '../qa/experience-capezzone-phone.png' });
  await move(0);
  expect((await pose()).listOpacity).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('keyboard focus reveals choices immediately and reduced motion clears the scroll stage', async ({
  page,
}) => {
  const { scene, move, pose } = await openScene(page, 1440);
  await move(0);
  const setting = page.getByRole('link', { name: 'SETTING', exact: true });
  await setting.focus();
  await expect(setting).toBeFocused();
  await expect.poll(async () => (await pose()).listOpacity).toBe(1);
  await expect
    .poll(() =>
      page
        .locator('[data-experience-layer="Debut"]')
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(scene).not.toHaveClass(/has-experience-motion/);
  await expect(scene.locator('.venue-experience-word').first()).toHaveCSS('transform', 'none');
  await expect(scene.locator('.venue-experience-list')).toHaveCSS('opacity', '1');
  const reduced = await pose();
  expect(reduced.hostHeight).toBeCloseTo(reduced.stageHeight, 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(scene).toHaveAttribute('data-experience-mode', 'split');
  await expect(scene.locator('.venue-experience-list')).toHaveCSS('opacity', '1');
});
