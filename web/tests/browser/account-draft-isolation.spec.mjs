import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
const webRoot = fileURLToPath(new URL('../..', import.meta.url));
const env = loadEnv('development', webRoot, 'VITE_');
test.setTimeout(150000);

test('a delayed submission clears only its original account and draft', async ({
  page,
  request,
}) => {
  test.skip(process.env.HANDA_REAL_API !== '1', 'Run the account isolation check explicitly.');
  const accounts = [],
    password = `Hn!${crypto.randomUUID()}`;
  let release = () => {},
    seen = () => {},
    held = false;
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  const accepted = new Promise((resolve) => {
    seen = resolve;
  });
  page.on('response', async (response) => {
    if (response.url().includes('identitytoolkit.googleapis.com/v1/accounts:signUp')) {
      const result = await response.json();
      if (result.idToken) accounts.push({ uid: result.localId, token: result.idToken });
    }
  });
  await page.route('**/api/handa', async (route) => {
    if (route.request().postDataJSON()?.op === 'brief.submit' && !held) {
      held = true;
      const response = await route.fetch();
      expect(response.ok()).toBe(true);
      seen();
      await waiting;
      return route.fulfill({ response });
    }
    return route.continue();
  });
  const signup = async () => {
    const email = `handa-qa-${crypto.randomUUID()}@example.com`;
    await page.goto('./#signup?next=create');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'The occasion', exact: true })).toBeVisible();
    return email;
  };
  try {
    const email = await signup();
    await page.getByLabel('Event name', { exact: true }).fill('The original account submission');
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
    const original = await page.evaluate(() => {
      const { uid } = JSON.parse(localStorage.getItem('handa.firebase-session.v1'));
      return JSON.parse(localStorage.getItem(`handa.brief-form.v2.${uid}.new`)).draft.id;
    });
    await page.getByRole('button', { name: 'Submit event brief', exact: true }).click();
    await accepted;
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page).toHaveURL(/#home$/);
    await signup();
    await page.getByLabel('Event name', { exact: true }).fill('The second account private draft');
    await page.getByLabel('Event date', { exact: true }).fill('2027-08-19');
    await page.getByLabel('Estimated guests', { exact: true }).fill('64');
    await expect(page.locator('.brief-sync-status')).toHaveText(/^Saved ·/, { timeout: 45000 });
    const second = await page.evaluate(() => {
      const { uid } = JSON.parse(localStorage.getItem('handa.firebase-session.v1'));
      const key = `handa.brief-form.v2.${uid}.new`;
      return { uid, key, raw: localStorage.getItem(key) };
    });
    expect(second.uid).not.toBe(accounts[0].uid);
    expect(JSON.parse(second.raw).draft.name).toBe('The second account private draft');
    await page.evaluate((id) => {
      window.handaQaOldCleanup = false;
      const remove = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function (key) {
        if (key.startsWith('handa.brief-form.v2.') && key.endsWith('.' + id))
          window.handaQaOldCleanup = true;
        return remove.call(this, key);
      };
    }, original);
    release();
    await page.waitForFunction(() => window.handaQaOldCleanup);
    const restored = await page.evaluate((key) => localStorage.getItem(key), second.key);
    expect(restored).not.toBeNull();
    expect(JSON.parse(restored).draft).toEqual(JSON.parse(second.raw).draft);
    expect(
      await page.evaluate(
        ({ uid, id }) => [
          localStorage.getItem(`handa.brief-form.v2.${uid}.new`),
          localStorage.getItem(`handa.brief-form.v2.${uid}.${id}`),
        ],
        { uid: accounts[0].uid, id: original },
      ),
    ).toEqual([null, null]);
    await page.reload();
    await expect(page.getByLabel('Event name', { exact: true })).toHaveValue(
      'The second account private draft',
    );
    await expect(page.getByLabel('Estimated guests', { exact: true })).toHaveValue('64');
  } finally {
    release();
    for (const account of accounts) {
      execFileSync(
        process.execPath,
        ['--env-file=.env.local', '--import', 'tsx', 'scripts/cleanup-cloud-test.mts', account.uid],
        { cwd: webRoot, timeout: 60000, stdio: 'pipe' },
      );
      const removed = await request.post(
        'https://identitytoolkit.googleapis.com/v1/accounts:delete?key=' +
          env.VITE_FIREBASE_API_KEY,
        { data: { idToken: account.token } },
      );
      expect(removed.ok()).toBe(true);
    }
  }
});
