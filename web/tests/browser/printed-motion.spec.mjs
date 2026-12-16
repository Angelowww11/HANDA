import { test, expect } from '@playwright/test';
const position = async (page, selector, fraction) => {
  await page
    .locator(selector)
    .evaluate(
      (el, f) =>
        scrollTo({
          top: scrollY + el.getBoundingClientRect().top - innerHeight * f,
          behavior: 'instant',
        }),
      fraction,
    );
  await page.waitForTimeout(900);
};
const pose = (node) => {
  const style = getComputedStyle(node),
    m = new DOMMatrix(style.transform);
  return {
    x: m.m41,
    y: m.m42,
    skew: Math.abs(m.m12) + Math.abs(m.m21),
    opacity: Number(style.opacity),
    clip: style.clipPath,
  };
};
for (const width of [390, 1440]) {
  test(`opposing photographs, copy, and headline rows follow scrolling at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.manifesto-solid')).toHaveText([
      'FROM A LITTLE IDEA',
      'to a lasting',
      'memory.',
    ]);
    await expect(page.locator('.manifesto-solid .venue-heading-char')).toHaveCount(0);
    await position(page, '.venue-kinetic-title', 0.7);
    const before = await page
      .locator('.manifesto-type-track')
      .evaluateAll((nodes) => nodes.map((el) => new DOMMatrix(getComputedStyle(el).transform).m41));
    await position(page, '.venue-kinetic-title', 0.2);
    const after = await page
      .locator('.manifesto-type-track')
      .evaluateAll((nodes) => nodes.map((el) => new DOMMatrix(getComputedStyle(el).transform).m41));
    expect(after[0]).toBeGreaterThan(before[0]);
    expect(after[1]).toBeLessThan(before[1]);
    expect(after[2]).toBeGreaterThan(before[2]);
    await page.screenshot({ path: `../qa/v4-heading-${width}.png` });
    for (const [selector, sign] of [
      ['.venue-portrait', -1],
      ['.venue-detail', 1],
    ]) {
      const frame = page.locator(`${selector} .event-photo`);
      await position(page, selector, 0.9);
      const start = await frame.evaluate(pose);
      expect(start.x * sign).toBeGreaterThan(5);
      await position(page, selector, 0.64);
      const mid = await frame.evaluate(pose);
      expect(mid.x * sign).toBeGreaterThan(1);
      expect(mid.x * sign).toBeLessThan(start.x * sign);
      expect(mid.y).toBe(0);
      expect(mid.skew).toBe(0);
      expect(mid.clip).toMatch(/^inset\(0/);
      await page.waitForTimeout(450);
      expect((await frame.evaluate(pose)).x).toBeCloseTo(mid.x, 0);
      await position(page, selector, 0.25);
      expect((await frame.evaluate(pose)).x).toBeCloseTo(0, 0);
      await position(page, selector, 0.64);
      expect((await frame.evaluate(pose)).x).toBeCloseTo(mid.x, 0);
      expect(await frame.locator('img').evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(
        true,
      );
    }
    for (const [selector, sign] of [
      ['.venue-lead', -1],
      ['.venue-manifesto-followup > p:first-child', 1],
    ]) {
      await position(page, selector, 0.8);
      const copy = await page.locator(selector).evaluate(pose);
      expect(copy.x * sign).toBeGreaterThan(1);
      expect(copy.y).toBe(0);
      await position(page, selector, 0.4);
      expect((await page.locator(selector).evaluate(pose)).x).toBeCloseTo(0, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test('the integrated headline keeps a readable static composition under reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#venue');
  await expect(page.locator('.manifesto-solid')).toHaveCount(3);
  const geometry = await page.locator('.manifesto-solid').evaluateAll((nodes) =>
    nodes.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        visible: r.width > 0,
        transform: getComputedStyle(el).transform,
      };
    }),
  );
  expect(geometry.every((g) => g.visible && g.left > -1 && g.right < 1440)).toBe(true);
  expect(
    await page.locator('.venue-portrait img').evaluate((el) => getComputedStyle(el).transform),
  ).toBe('none');
});
