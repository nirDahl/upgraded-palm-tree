// @ts-check
// Toolshop (Practice Software Testing) suite. Runs against Toolshop on this PC or in CI.
// Start Toolshop first: npm run toolshop:start   Then: npm run test:toolshop
const { defineConfig, devices } = require('@playwright/test');

const isCI = !!process.env.CI;

module.exports = defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: isCI,         // fail CI if someone leaves test.only in the code
  retries: isCI ? 1 : 0,    // our own copy of the site is stable, so one retry is enough to spot flakiness
  workers: isCI ? 2 : undefined,
  timeout: 45_000,
  expect: { timeout: 10_000 },

  // Paths are relative to this folder (toolshop/).
  reporter: [
    ['list'],
    ...(isCI ? [['github']] : []),
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  use: {
    baseURL: process.env.TOOLSHOP_UI || 'http://localhost:4200',
    testIdAttribute: 'data-test', // Toolshop marks elements with data-test="..."
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
  ],
});
