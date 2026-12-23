const { test, expect } = require('../../fixtures');
const { parseMoney } = require('../../support/money');

test.describe('Product page', () => {
  test('shows the same name and price as the API @smoke', async ({ api, productPage }) => {
    const product = await api.findProduct('Combination Pliers');

    await productPage.open(product.id);

    await expect(productPage.name).toHaveText(product.name);
    expect(parseMoney(await productPage.unitPrice.textContent())).toBe(product.price);
  });

  test('an out-of-stock product cannot be added to the cart @regression', async ({ api, productPage }) => {
    const product = await api.findOutOfStockProduct();

    await productPage.open(product.id);

    await expect(productPage.outOfStock).toBeVisible();
    await expect(productPage.addToCartButton).toBeDisabled();
  });

  test('the quantity buttons change the quantity @regression', async ({ api, productPage }) => {
    const product = await api.findProduct('Combination Pliers');
    await productPage.open(product.id);

    await productPage.increaseQuantity.click();
    await productPage.increaseQuantity.click();
    await expect(productPage.quantity).toHaveValue('3');

    await productPage.decreaseQuantity.click();
    await expect(productPage.quantity).toHaveValue('2');
  });
});
