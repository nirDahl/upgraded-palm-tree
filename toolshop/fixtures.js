// Fixtures for the Toolshop suite: page objects and an API client in every test.
const base = require('@playwright/test');
const { ToolshopApi, API_URL } = require('./support/api');
const { HomePage } = require('./pages/HomePage');
const { ProductPage } = require('./pages/ProductPage');
const { CartPage } = require('./pages/CartPage');
const { LoginPage } = require('./pages/LoginPage');
const { CheckoutPage } = require('./pages/CheckoutPage');

const test = base.test.extend({
  api: async ({ playwright }, use) => {
    const request = await playwright.request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    await use(new ToolshopApi(request));
    await request.dispose();
  },

  homePage: async ({ page }, use) => use(new HomePage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
});

module.exports = { test, expect: base.expect };
