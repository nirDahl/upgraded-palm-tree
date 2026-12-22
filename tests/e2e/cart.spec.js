//@ts-check
const { test, expect } = require('../../fixtures');

test.describe('Cart', () => {
  test('add two products and see both in the cart @smoke @regression', async ({ productsPage, cartPage }) => {
    await productsPage.open();

    const first = await test.step('add first product', async () => {
      const name = await productsPage.addToCartByIndex(0);
      await productsPage.continueShopping();
      return name;
    });

    const second = await test.step('add second product', async () => {
      return productsPage.addToCartByIndex(1);
    });

    await productsPage.viewCart();

    await expect(cartPage.rows).toHaveCount(2);
    await expect(cartPage.productNames).toContainText([first, second]);
  });
});
