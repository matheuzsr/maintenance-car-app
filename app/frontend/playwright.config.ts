import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.E2E_FRONTEND_URL ?? 'http://localhost:3101',
    launchOptions: { executablePath: process.env.E2E_CHROME_PATH },
  },
});
