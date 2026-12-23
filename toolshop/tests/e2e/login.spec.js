const { test, expect } = require('../../fixtures');
const { CUSTOMER } = require('../../support/api');

test.describe('Sign in', () => {
  test('a customer can sign in @smoke', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(CUSTOMER);

    await expect(loginPage.pageTitle).toHaveText('My account');
  });

  // Uses an unknown email on purpose: wrong passwords for a real account lock it after a few tries.
  test('wrong credentials show an error @regression', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login({ email: `nobody-${Date.now()}@example.com`, password: 'wrong-password' });

    await expect(loginPage.error).toContainText('Invalid email or password');
  });

  test('a signed-in customer can sign out @regression', async ({ loginPage }) => {
    await loginPage.loginAs(CUSTOMER);

    await loginPage.menu.click();
    await loginPage.signOut.click();

    await expect(loginPage.signInLink).toBeVisible();
  });
});
