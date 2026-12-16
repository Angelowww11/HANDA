import { defineConfig } from '@playwright/test';
const publicSite = process.env.HANDA_CHECK_PUBLIC === 'true';
const externalBaseURL = process.env.HANDA_E2E_BASE_URL;
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 90000,
  expect: { timeout: 10000 },
  workers: 2,
  reporter: 'list',
  outputDir: process.env.HANDA_E2E_OUTPUT ?? 'test-results',
  use: {
    baseURL:
      externalBaseURL ??
      (publicSite ? 'https://handa-albertos.vercel.app/' : 'http://127.0.0.1:4173/'),
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'en-PH',
  },
  webServer:
    publicSite || externalBaseURL
      ? undefined
      : {
          command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
          url: 'http://127.0.0.1:4173/',
          reuseExistingServer: false,
        },
});
