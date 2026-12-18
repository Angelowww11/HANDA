import { test, expect } from './auth.fixture.mjs';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLQAAAAAElFTkSuQmCC',
  'base64',
);

async function openInspiration(page) {
  await page.goto('./#create');
  await page.getByLabel('Event name', { exact: true }).fill('A future view');
  await page.getByLabel('Event date', { exact: true }).fill('2027-08-12');
  await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
  await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to venue', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to inspiration', exact: true }).click();
  await expect(page.getByRole('region', { name: 'AI event preview', exact: true })).toBeVisible();
}

test('the AI preview is an honest inactive placeholder without a generation request', async ({
  page,
}) => {
  await openInspiration(page);
  const placeholder = page.getByRole('region', { name: 'AI event preview', exact: true });
  await expect(placeholder).toBeVisible();
  await expect(placeholder).toContainText('Concept only');
  await expect(placeholder).toContainText('Image generation is not available yet.');
  await expect(placeholder).toContainText('Forest & gold');
  await expect(placeholder.locator('img, canvas, svg, input, textarea')).toHaveCount(0);
  await expect(page.getByLabel('Inspiration links (one per line)', { exact: true })).toHaveCount(0);
  const button = placeholder.getByRole('button', { name: 'Generate preview', exact: true });
  await expect(button).toBeDisabled();
  const requests = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'fetch' || request.resourceType() === 'xhr') {
      requests.push(request.url());
    }
  });
  await button.evaluate((node) => node.click());
  await page.waitForTimeout(150);
  expect(requests).toEqual([]);
});

test('the placeholder keeps saved links and the picture picker works on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openInspiration(page);
  await page.evaluate(() => {
    const key = 'handa.brief-form.v2.demo.new';
    const cached = JSON.parse(localStorage.getItem(key));
    cached.draft.inspirationLinks = ['https://example.com/saved-reference'];
    localStorage.setItem(key, JSON.stringify(cached));
  });
  await page.reload();
  const placeholder = page.getByRole('region', { name: 'AI event preview', exact: true });
  await expect(placeholder).toContainText('No pictures added');
  await page.getByLabel('I have permission to use the pictures I add.').check();
  await page.getByLabel('Add reference pictures', { exact: true }).setInputFiles({
    name: 'my-setting.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(placeholder).toContainText('1 added');
  await page
    .getByLabel('What should we notice in your references?', { exact: true })
    .fill('The flowers and the candlelight.');
  await expect(placeholder.getByRole('button', { name: 'Generate preview' })).toBeDisabled();
  expect(
    await page.evaluate(() => {
      const cached = JSON.parse(localStorage.getItem('handa.brief-form.v2.demo.new'));
      return cached.draft.inspirationLinks;
    }),
  ).toEqual(['https://example.com/saved-reference']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
