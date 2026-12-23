const { test, expect } = require('../../fixtures');

test.describe('Login', () => {
  test('invalid credentials show an error @smoke', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(`nobody_${Date.now()}@example.com`, 'wrong-password');

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.page).toHaveURL(/\/login/);
  });

  test('home page navigation reaches login @regression', async ({ homePage, loginPage }) => {
    await homePage.open();
    await homePage.goToLogin();

    await expect(loginPage.emailInput).toBeVisible();
  });
});
