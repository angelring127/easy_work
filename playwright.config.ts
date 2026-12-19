import { defineConfig, devices } from '@playwright/test';
import { loadTestEnvironment } from './e2e/utils/test-environment';

loadTestEnvironment();

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const appPort = new URL(appUrl).port || '3000';

export default defineConfig({
  testDir: './e2e/specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['list']
  ],
  use: {
    baseURL: appUrl,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: process.env.SKIP_PLAYWRIGHT_WEBSERVER
    ? undefined
    : {
        command: `npm run dev -- --port ${appPort}`,
        url: appUrl,
        reuseExistingServer: false,
        timeout: 120 * 1000,
      },
});
