// @ts-check
// Config for the Toolshop trial only. The main suite keeps using playwright.config.js.
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  retries: 0, // a trial should show real behaviour, not hide it behind retries
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['github'], ['html', { open: 'never', outputFolder: '../playwright-report-trial' }]],
  use: {
    baseURL: process.env.TOOLSHOP_UI || 'http://localhost:4200',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
});
