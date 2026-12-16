import { test, expect, request as playwrightRequest } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const webRoot = fileURLToPath(new URL('../..', import.meta.url));
const env = loadEnv('development', webRoot, 'VITE_');
test.setTimeout(180000);

test('retry and conflict recovery preserve both drafts and independent private pictures', async ({
  page,
  browser,
  request,
  baseURL,
}) => {
  test.skip(process.env.HANDA_REAL_API !== '1', 'Run the real cloud recovery explicitly.');
  const email = `handa-qa-${crypto.randomUUID()}@example.com`,
    password = `Hn!${crypto.randomUUID()}`;
  let token = '',
    uid = '',
    second;
  page.on('response', async (response) => {
    if (response.url().includes('identitytoolkit.googleapis.com/v1/accounts:signUp')) {
      const result = await response.json();
      if (result.idToken) {
        token = result.idToken;
        uid = result.localId;
      }
    }
  });
  const records = async () => {
    const response = await request.post('/api/handa', {
      headers: { Authorization: `Bearer ${token}` },
      data: { op: 'drafts.list' },
    });
    expect(response.ok()).toBe(true);
    return (await response.json()).briefs;
  };
  const saved = (view) =>
    expect(view.locator('.brief-sync-status')).toHaveText(/^Saved ·/, { timeout: 45000 });
  const inspiration = async (view) => {
    await view.getByRole('button', { name: 'Continue to style', exact: true }).click();
    await view.getByRole('button', { name: 'Continue to venue', exact: true }).click();
    await view.getByRole('button', { name: 'Continue to inspiration', exact: true }).click();
  };
  try {
    await page.goto('./#signup?next=create');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await page.getByLabel('Event name', { exact: true }).fill('Recovery celebration');
    await page.getByLabel('Event date', { exact: true }).fill('2027-07-19');
    await page.getByLabel('Estimated guests', { exact: true }).fill('48');
    await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
    await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to venue', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to inspiration', exact: true }).click();
    await saved(page);
    const id = (await records())[0].brief.id;
    // A temporary service error must leave an explicit retry control.
    let failing = true;
    await page.route('**/api/handa', async (route) => {
      if (failing && route.request().postDataJSON()?.op === 'draft.save')
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Temporary QA connection failure.' }),
        });
      return route.continue();
    });
    const notes = (view) =>
      view.getByLabel('What should we notice in your references?', { exact: true });
    await notes(page).fill('Device answers after a temporary failure');
    await expect(page.getByRole('button', { name: 'Retry saving', exact: true })).toBeVisible();
    failing = false;
    await page.getByRole('button', { name: 'Retry saving', exact: true }).click();
    await saved(page);
    expect((await records()).find((record) => record.brief.id === id).brief.inspiration.notes).toBe(
      'Device answers after a temporary failure',
    );
    await page.getByLabel('I have permission to use the pictures I add.').check();
    const image = await sharp({
      create: { width: 24, height: 16, channels: 3, background: '#dce2d9' },
    })
      .png()
      .toBuffer();
    await page
      .getByLabel('Add reference pictures', { exact: true })
      .setInputFiles({ name: 'recovery-reference.png', mimeType: 'image/png', buffer: image });
    await expect(page.getByText('Pictures saved privately.', { exact: true })).toBeVisible({
      timeout: 45000,
    });
    await saved(page);
    await expect.poll(async () => (await records()).find((record) => record.brief.id === id).brief.inspiration.photos.length, { timeout: 45000 }).toBe(1);
    const originalPhoto = (await records()).find((record) => record.brief.id === id).brief
      .inspiration.photos[0];
    second = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 } });
    const another = await second.newPage();
    // The sign-in destination must retain this specific brief ID.
    await another.goto(`./#signin?next=${encodeURIComponent(`create?draft=${id}`)}`);
    await another.getByLabel('Email address', { exact: true }).fill(email);
    await another.getByLabel('Password', { exact: true }).fill(password);
    await another.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(another).toHaveURL(new RegExp(`#create\\?draft=${id}$`));
    await expect(another.getByLabel('Event name', { exact: true })).toHaveValue(
      'Recovery celebration',
    );
    await inspiration(another);
    await expect(another.getByAltText('Reference: recovery-reference.png')).toBeVisible({
      timeout: 45000,
    });
    await notes(page).fill('The cloud version stays unchanged');
    await saved(page);
    await notes(another).fill('These separate device answers must survive');
    await expect(another.getByRole('button', { name: 'Recover draft', exact: true })).toBeVisible({
      timeout: 45000,
    });
    await notes(another).fill('The latest separate device answers must survive');
    await another.getByRole('button', { name: 'Recover draft', exact: true }).click();
    const modal = another.getByRole('dialog', { name: 'Keep both draft versions', exact: true });
    await expect(modal).toBeVisible();
    // A full device must never erase the original answers or leave partial picture copies.
    await another.evaluate(() => {
      const original = Storage.prototype.setItem;
      window.handaQaStorageFailure = true;
      Storage.prototype.setItem = function (key, value) {
        if (
          window.handaQaStorageFailure &&
          key.startsWith('handa.workspace.v1.') &&
          JSON.parse(value).events.length > 1
        )
          throw new DOMException('QA storage is full', 'QuotaExceededError');
        return original.call(this, key, value);
      };
    });
    await modal.getByRole('button', { name: 'Keep both drafts', exact: true }).click();
    await expect(modal.getByRole('button', { name: 'Close dialog', exact: true })).toBeDisabled();
    await another.keyboard.press('Escape');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('alert')).toContainText('Free some device storage');
    expect((await records()).length).toBe(1);
    await another.evaluate(() => {
      window.handaQaStorageFailure = false;
    });
    await modal.getByRole('button', { name: 'Keep both drafts', exact: true }).click();
    await expect(modal).toHaveCount(0);
    await expect(another).not.toHaveURL(new RegExp(`draft=${id}$`));
    await expect(notes(another)).toHaveValue('The latest separate device answers must survive');
    await expect(another.getByAltText('Reference: recovery-reference.png')).toBeVisible();
    await expect(another.getByText('Pictures saved privately.', { exact: true })).toBeVisible({
      timeout: 45000,
    });
    await saved(another);
    const both = await records();
    expect(both.length).toBe(2);
    const original = both.find((record) => record.brief.id === id),
      copy = both.find((record) => record.brief.id !== id);
    expect(original.brief.inspiration.notes).toBe('The cloud version stays unchanged');
    expect(original.brief.inspiration.photos).toEqual([originalPhoto]);
    expect(copy.brief.inspiration.notes).toBe('The latest separate device answers must survive');
    expect(copy.brief.inspiration.photos).toHaveLength(1);
    expect(copy.brief.inspiration.photos[0]).not.toBe(originalPhoto);
    expect(copy.status).toBe('Draft');
    await another.reload();
    await expect(notes(another)).toHaveValue('The latest separate device answers must survive');
    await expect(another.getByAltText('Reference: recovery-reference.png')).toBeVisible();
  } finally {
    await second?.close().catch(() => undefined);
    if (uid)
      execFileSync(
        process.execPath,
        ['--env-file=.env.local', '--import', 'tsx', 'scripts/cleanup-cloud-test.mts', uid],
        { cwd: webRoot, timeout: 60000, stdio: 'pipe' },
      );
    if (token) {
      const cleanup = await playwrightRequest.newContext();
      const removed = await cleanup.post(
        'https://identitytoolkit.googleapis.com/v1/accounts:delete?key=' +
          env.VITE_FIREBASE_API_KEY,
        { data: { idToken: token } },
      );
      expect(removed.ok()).toBe(true);
      await cleanup.dispose();
    }
  }
});
