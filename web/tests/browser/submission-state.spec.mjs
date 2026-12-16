import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
const webRoot = fileURLToPath(new URL('../..', import.meta.url));
const env = loadEnv('development', webRoot, 'VITE_');
test.setTimeout(120000);

test('pending submission protects its answers and a failed request restores editing', async ({
  page,
  request,
}) => {
  test.skip(process.env.HANDA_REAL_API !== '1', 'Run the real submission check explicitly.');
  const email = `handa-qa-${crypto.randomUUID()}@example.com`,
    password = `Hn!${crypto.randomUUID()}`;
  let uid = '',
    token = '',
    release = () => {},
    seen = () => {},
    first = true;
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  const submitted = new Promise((resolve) => {
    seen = resolve;
  });
  page.on('response', async (response) => {
    if (response.url().includes('identitytoolkit.googleapis.com/v1/accounts:signUp')) {
      const result = await response.json();
      if (result.idToken) {
        token = result.idToken;
        uid = result.localId;
      }
    }
  });
  await page.route('**/api/handa', async (route) => {
    if (route.request().postDataJSON()?.op === 'brief.submit' && first) {
      first = false;
      seen();
      await waiting;
      return route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Temporary submission failure. Try again.' }),
      });
    }
    return route.continue();
  });
  try {
    await page.goto('./#signup?next=create');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await page.getByLabel('Event name', { exact: true }).fill('Pending submission celebration');
    await page.getByLabel('Event date', { exact: true }).fill('2027-07-19');
    await page.getByLabel('Estimated guests', { exact: true }).fill('48');
    await page.getByRole('button', { name: 'Continue to style', exact: true }).click();
    await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to venue', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to inspiration', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to contact', exact: true }).click();
    await page.getByLabel('Contact name', { exact: true }).fill('HANDA QA');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page
      .getByLabel('The venue team can use these contact details for this event request.', {
        exact: true,
      })
      .check();
    await page.getByRole('button', { name: 'Continue to review', exact: true }).click();
    await page.getByRole('button', { name: 'Submit event brief', exact: true }).click();
    await submitted;
    await expect(page.getByRole('button', { name: 'Edit occasion', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Choose Debut', exact: true })).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Choose Family gathering', exact: true }),
    ).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
    release();
    await expect(page.getByRole('alert')).toContainText('Temporary submission failure');
    await expect(page.getByRole('button', { name: 'Choose Debut', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Edit occasion', exact: true }).click();
    await page.getByLabel('Event name', { exact: true }).fill('Revised after the failed request');
    await page.getByRole('button', { name: '06 Review', exact: true }).click();
    await page.getByRole('button', { name: 'Submit event brief', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Your brief is with us.', exact: true }),
    ).toBeVisible({ timeout: 45000 });
    const response = await request.post('/api/handa', {
      headers: { Authorization: `Bearer ${token}` },
      data: { op: 'drafts.list' },
    });
    const records = (await response.json()).briefs;
    expect(records).toHaveLength(1);
    expect(records[0].brief.name).toBe('Revised after the failed request');
    expect(records[0].brief.occasion).toBe('Wedding');
    expect(records[0].status).toBe('New');
    await expect(page.getByRole('button', { name: 'Choose Debut', exact: true })).toBeDisabled();
  } finally {
    release();
    if (uid)
      execFileSync(
        process.execPath,
        ['--env-file=.env.local', '--import', 'tsx', 'scripts/cleanup-cloud-test.mts', uid],
        { cwd: webRoot, timeout: 60000, stdio: 'pipe' },
      );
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
