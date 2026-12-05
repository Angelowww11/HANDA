import { defineConfig } from '@playwright/test';
const publicSite = process.env.HANDA_CHECK_PUBLIC === 'true';
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 90000,
  expect: { timeout: 10000 },
  workers: 2,
  reporter: 'list',
  outputDir: 'test-results',
  use: {
    baseURL: publicSite ? 'https://angelowww11.github.io/HANDA/' : 'http://127.0.0.1:4173/',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'en-PH',
  },
  webServer: publicSite
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
        url: 'http://127.0.0.1:4173/',
        reuseExistingServer: false,
      },
});
