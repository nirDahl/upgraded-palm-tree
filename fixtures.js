// Custom fixtures: every test gets ready-made page objects and an ad-free page.
const base = require('@playwright/test');
const { HomePage } = require('./pages/HomePage');
const { LoginPage } = require('./pages/LoginPage');
const { ProductsPage } = require('./pages/ProductsPage');
const { CartPage } = require('./pages/CartPage');

// The demo site shows third-party ads that cover buttons and cause flaky clicks.
const AD_HOSTS = /googlesyndication|doubleclick|googleadservices|adservice|fundingchoices/;

const test = base.test.extend({
  page: async ({ page }, use) => {
    await page.route(AD_HOSTS, (route) => route.abort());

    // If a cookie-consent dialog appears (e.g. EU visitors), accept it automatically.
    await page.addLocatorHandler(
      page.getByRole('button', { name: /consent/i }),
      async (btn) => btn.click()
    );

    await use(page);
  },

  homePage: async ({ page }, use) => use(new HomePage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
});

module.exports = { test, expect: base.expect };
