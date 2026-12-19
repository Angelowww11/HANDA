import { test, expect } from '@playwright/test';
import { revealExperience } from './experience.helpers.mjs';
for (const width of [390, 1440]) {
  test(`rapid experience choices keep one readable label and the latest photograph at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#experience');
    await revealExperience(page);
    await expect(
      page.getByRole('link', { name: 'Begin your event', exact: true }),
    ).toBeInViewport();
    const links = page.locator('.venue-experience-list > a');
    for (const index of [1, 2, 0, 1]) await links.nth(index).focus();
    await expect(links.nth(1)).toHaveClass('is-current');
    await expect
      .poll(() =>
        page
          .locator('[data-experience-layer="Debut"]')
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    await expect(page.locator('[data-experience-layer]')).toHaveCount(3);
    await expect(page.locator('.venue-experience-backing')).toHaveCSS('opacity', '1');
    await expect(links.nth(1).locator('.experience-label-track > span')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}
test('six process chapters lead to an editable contact form without moving its input', async ({
  page,
}) => {
  await page.goto('./#venue');
  await expect(page.locator('.venue-large-number')).toHaveText([
    '01',
    '02',
    '03',
    '04',
    '05',
    '06',
  ]);
  await expect(page.locator('.process-icon')).toHaveCount(0);
  await page.goto('./#contact');
  const name = page.locator('.venue-enquiry input[name="name"]');
  await name.scrollIntoViewIfNeeded();
  const before = await name.boundingBox();
  await name.fill('Scene check');
  const after = await name.boundingBox();
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.y).toBeCloseTo(before.y, 0);
  await expect(name).toHaveValue('Scene check');
});
