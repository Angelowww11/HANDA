import { test as base, expect } from '@playwright/test';

// Workspace regression tests use a real, browser-local prototype session.
// The public-site tests separately exercise the sign-in form and route gate.
export const test = base.extend({
  demoSession: [
    async ({ page }, use) => {
      await page.addInitScript(() => {
        sessionStorage.setItem(
          'handa.demo-session.v1',
          JSON.stringify({
            name: 'QA planner',
            mode: 'demo',
            expiresAt: Date.now() + 3600000,
          }),
        );
      });
      await use();
    },
    { auto: true },
  ],
});
export { expect };
