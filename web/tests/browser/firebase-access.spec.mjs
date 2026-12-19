import { test, expect } from '@playwright/test';
import { loadEnv } from 'vite';
const env = loadEnv('development', process.cwd(), 'VITE_');
test.setTimeout(45000);
test('a failed account module leaves an actionable error and active controls',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route(/\/(?:assets\/firebaseClient-[^/]+\.js|src\/services\/firebaseClient\.ts)(?:\?.*)?$/,route=>route.abort());
  await page.goto('./#signin?next=overview');
  await page.getByLabel('Email address',{exact:true}).fill('qa@example.com');
  await page.getByRole('button',{name:'Reset password',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Check your connection');
  await expect(page.getByRole('button',{name:'Continue with demo account',exact:true})).toBeEnabled();
  expect(errors).toEqual([]);
});
test('account access fits a 390px screen and keeps its field labels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#signup?next=create');
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Create account', exact: true }).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: '../qa/stage7b-access-390.png' });
});
test('account fields validate without losing the selected occasion or demo access', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('handa.occasion-intent', 'Debut'));
  await page.goto('./#signup?next=create');
  await expect(page.getByRole('button', { name: 'Create account', exact: true })).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill('invalid');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('valid email');
  await page.getByLabel('Email address', { exact: true }).fill('qa@example.com');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('8 characters');
  await page.getByRole('button', { name: 'Continue with demo account', exact: true }).click();
  await expect(page).toHaveURL(/#create$/);
  await expect(page.getByRole('combobox', { name: 'Occasion', exact: true })).toHaveValue('Debut');
});
test('a real Firebase guest receives a separate workspace and keeps sign-in after refresh', async ({
  page,
  request,
}) => {
  test.skip(process.env.HANDA_REAL_AUTH !== '1', 'Run the real Firebase check explicitly.');
  let token = '';
  page.on('response', async (response) => {
    if (response.url().includes('identitytoolkit.googleapis.com/v1/accounts:signUp')) {
      const result = await response.json();
      if (result.idToken) token = result.idToken;
    }
  });
  try {
    await page.goto('./#signin?next=overview');
    await page
      .getByLabel('What should we call you? (optional)', { exact: true })
      .fill('Cloud QA guest');
    await page.getByRole('button', { name: 'Continue as guest', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Make room for your celebration.' }),
    ).toBeVisible();
    await expect(page.getByText('Maya & Luis', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reset sample data', exact: true })).toHaveCount(
      0,
    );
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Make room for your celebration.' }),
    ).toBeVisible();
    const session = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('handa.firebase-session.v1')),
    );
    expect(session.mode).toBe('firebase');
    expect(session.name).toBe('Cloud QA guest');
    expect(session.anonymous).toBe(true);
    await page.getByRole('button', { name: 'Create an event', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'The occasion', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page).toHaveURL(/#home$/);
    await page.goto('./#studio');
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  } finally {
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
test('a guest can create an email account without changing ownership, then sign in again', async ({
  page,
  request,
}) => {
  test.skip(process.env.HANDA_REAL_AUTH !== '1', 'Run the real Firebase check explicitly.');
  let token = '';
  page.on('response', async (response) => {
    if (
      /identitytoolkit.googleapis.com\/v1\/accounts:(signUp|signInWithPassword)/.test(
        response.url(),
      )
    ) {
      const result = await response.json();
      if (result.idToken) token = result.idToken;
    }
  });
  const email = `handa-qa-${crypto.randomUUID()}@example.com`,
    password = `Hn!${crypto.randomUUID()}`;
  try {
    await page.goto('./#signin?next=overview');
    await page.getByRole('button', { name: 'Continue as guest', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Make room for your celebration.' }),
    ).toBeVisible();
    const original = await page.evaluate(
      () => JSON.parse(localStorage.getItem('handa.firebase-session.v1')).uid,
    );
    await page.goto('./#signup?next=overview');
    await page
      .getByLabel('What should we call you? (optional)', { exact: true })
      .fill('Account QA planner');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Make room for your celebration.' }),
    ).toBeVisible();
    const upgraded = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('handa.firebase-session.v1')),
    );
    expect(upgraded.uid).toBe(original);
    expect(upgraded.anonymous).toBe(false);
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page).toHaveURL(/#home$/);
    await page.goto('./#signin?next=overview');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Make room for your celebration.' }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => JSON.parse(localStorage.getItem('handa.firebase-session.v1')).uid),
    ).toBe(original);
  } finally {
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
