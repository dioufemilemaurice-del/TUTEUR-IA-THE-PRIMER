import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 300_000,
  expect: { timeout: 30_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.LEON_URL ?? 'http://localhost:8081',
    trace: 'off',
    launchOptions: { executablePath, args: ['--no-sandbox'] },
  },
  projects: [{ name: 'phone', use: { ...devices['iPhone 13'], browserName: 'chromium', defaultBrowserType: 'chromium' } }],
  webServer: process.env.LEON_URL
    ? undefined
    : { command: 'node scripts/serve-dist.mjs dist 8081', url: 'http://localhost:8081', reuseExistingServer: true },
});
