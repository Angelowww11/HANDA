import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';
import sharp from 'sharp';
const env = loadEnv('development', process.cwd(), 'VITE_');
test.setTimeout(120000);
test('private cloud drafts synchronize between two browser contexts and reopen with the newest answers', async ({
  page,
  browser,
  request,
  baseURL,
}) => {
  test.skip(process.env.HANDA_REAL_API !== '1', 'Run the real cloud flow explicitly.');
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
  try {
    await page.goto('./#signup?next=create');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'The occasion', exact: true })).toBeVisible();
    await page.getByLabel('Event name', { exact: true }).fill('HANDA QA cloud celebration');
    await page.getByLabel('Event date', { exact: true }).fill('2027-07-10');
    await page.getByLabel('Estimated guests', { exact: true }).fill('72');
    await expect(page.locator('.brief-sync-status')).toHaveText(/^Saved ·/, { timeout: 45000 });
    const listed = await request.post('/api/handa', {
      headers: { Authorization: `Bearer ${token}` },
      data: { op: 'drafts.list' },
    });
    expect(listed.ok()).toBe(true);
    const records = (await listed.json()).briefs;
    expect(
      records.some(
        (record) =>
          record.brief.name === 'HANDA QA cloud celebration' && record.brief.guestCount === 72,
      ),
    ).toBe(true);
    second = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 } });
    const another = await second.newPage();
    await another.goto('./#signin?next=events');
    await another.getByLabel('Email address', { exact: true }).fill(email);
    await another.getByLabel('Password', { exact: true }).fill(password);
    await another.getByRole('button', { name: 'Sign in', exact: true }).click();
    await another
      .getByRole('button', { name: 'Open HANDA QA cloud celebration', exact: true })
      .click();
    await expect(another.getByLabel('Estimated guests', { exact: true })).toHaveValue('72');
    await another.getByLabel('Estimated guests', { exact: true }).fill('88');
    await expect(another.locator('.brief-sync-status')).toHaveText(/^Saved ·/, { timeout: 45000 });
    await page.getByRole('button', { name: 'My events', exact: true }).click();
    await page.getByRole('button', { name: 'Refresh saved briefs', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Refresh saved briefs', exact: true }),
    ).toBeEnabled();
    await page
      .getByRole('button', { name: 'Open HANDA QA cloud celebration', exact: true })
      .click();
    await expect(page.getByLabel('Estimated guests', { exact: true })).toHaveValue('88');
    await expect(page.locator('.brief-sync-status')).toHaveText(/^Saved ·/, { timeout: 45000 });
    await page.context().setOffline(true);
    await page.getByLabel('Event name', { exact: true }).fill('HANDA QA cloud offline celebration');
    await expect(page.locator('.brief-sync-status')).toContainText('Offline, kept on this device');
    const offline = await request.post('/api/handa', {
      headers: { Authorization: `Bearer ${token}` },
      data: { op: 'drafts.list' },
    });
    expect((await offline.json()).briefs[0].brief.name).toBe('HANDA QA cloud celebration');
    await page.context().setOffline(false);
    await expect(page.locator('.brief-sync-status')).toHaveText(/^Saved ·/, { timeout: 45000 });
    const synchronized = await request.post('/api/handa', {
      headers: { Authorization: `Bearer ${token}` },
      data: { op: 'drafts.list' },
    });
    expect((await synchronized.json()).briefs[0].brief.name).toBe(
      'HANDA QA cloud offline celebration',
    );
    await page.getByRole('button', { name: 'Continue to style' }).click();
    await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to venue' }).click();
    await page.getByRole('button', { name: 'Continue to inspiration' }).click();
    await page.getByLabel('I have permission to use the pictures I add.').check();
    const image = await sharp({
      create: { width: 24, height: 16, channels: 3, background: '#dce2d9' },
    })
      .png()
      .toBuffer();
    await page
      .getByLabel('Add reference pictures', { exact: true })
      .setInputFiles({ name: 'cloud-reference.png', mimeType: 'image/png', buffer: image });
    await expect(page.getByAltText('New reference: cloud-reference.png')).toBeVisible();
    await expect(page.getByText('Pictures saved privately.', { exact: true })).toBeVisible({
      timeout: 45000,
    });
    await page.reload();
    await expect(page.getByAltText('Reference: cloud-reference.png')).toBeVisible();
    await another.getByRole('button', { name: 'My events', exact: true }).click();
    await another.getByRole('button', { name: 'Refresh saved briefs', exact: true }).click();
    await expect(
      another.getByRole('button', { name: 'Refresh saved briefs', exact: true }),
    ).toBeEnabled();
    await another
      .getByRole('button', { name: 'Open HANDA QA cloud offline celebration', exact: true })
      .click();
    await another.getByRole('button', { name: 'Continue to style' }).click();
    await another.getByRole('button', { name: 'Continue to venue' }).click();
    await another.getByRole('button', { name: 'Continue to inspiration' }).click();
    await expect(another.getByAltText('Reference: cloud-reference.png')).toBeVisible({
      timeout: 45000,
    });
    await page.getByRole('button', { name: 'Remove cloud-reference.png', exact: true }).click();
    await expect(page.getByAltText('Reference: cloud-reference.png')).toHaveCount(0);
    const withoutPhoto = await request.post('/api/handa', {
      headers: { Authorization: `Bearer ${token}` },
      data: { op: 'drafts.list' },
    });
    expect((await withoutPhoto.json()).briefs[0].brief.inspiration.photos).toEqual([]);
  } finally {
    await second?.close().catch(() => undefined);
    if (uid) {
      execFileSync(
        process.execPath,
        ['--env-file=.env.local', '--import', 'tsx', 'scripts/cleanup-cloud-test.mts', uid],
        { cwd: process.cwd(), timeout: 60000, stdio: 'pipe' },
      );
    }
    if (token) {
      const removed = await request.post(
        'https://identitytoolkit.googleapis.com/v1/accounts:delete?key=' +
          env.VITE_FIREBASE_API_KEY,
        { data: { idToken: token } },
      );
      expect(removed.ok()).toBe(true);
    }
  }
});
