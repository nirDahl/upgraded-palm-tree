// @ts-check
const { defineConfig, devices } = require('@playwright/test');

const isCI = !!process.env.CI;

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,              // fail CI if someone leaves test.only in the code
  retries: isCI ? 2 : 0,         // retries help reveal flaky tests in the report
  workers: isCI ? 2 : undefined,
  timeout: 45_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    // Machine-readable results: used by scripts/notify-n8n.js to build the email
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'https://automationexercise.com',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
    // Turn these on once the suite is stable:
    // { name: 'firefox', testDir: './tests/e2e', use: { ...devices['Desktop Firefox'] } },
    // { name: 'mobile-chrome', testDir: './tests/e2e', use: { ...devices['Pixel 7'] } },
  ],
});
