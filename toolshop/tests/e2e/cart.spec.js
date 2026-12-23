const { test, expect } = require('../../fixtures');
const { parseMoney, cents } = require('../../support/money');

test.describe('Cart', () => {
  test('an added product shows in the header and the cart @smoke', async ({ api, productPage, homePage, cartPage }) => {
    const product = await api.findProduct('Combination Pliers');

    await productPage.open(product.id);
    await productPage.addToCart(1);
    await expect(homePage.cartQuantity).toHaveText('1');

    await cartPage.open();
    const line = cartPage.line('Combination Pliers');
    await expect(line.quantity).toHaveValue('1');
    expect(parseMoney(await line.linePrice.textContent())).toBe(product.price);
  });

  test('line prices and the total add up @regression', async ({ api, productPage, cartPage }) => {
    const items = [
      { product: await api.findProduct('Combination Pliers'), quantity: 2 },
      { product: await api.findProduct('Slip Joint Pliers'), quantity: 1 },
    ];
    for (const { product, quantity } of items) {
      await productPage.open(product.id);
      await productPage.addToCart(quantity);
    }

    await cartPage.open();
    let sumOfLines = 0;
    for (const { product, quantity } of items) {
      const line = cartPage.line(product.name);
      await expect(line.quantity).toHaveValue(String(quantity));
      const linePrice = parseMoney(await line.linePrice.textContent());
      expect(linePrice, `${product.name} line price`).toBe(cents(product.price * quantity));
      sumOfLines += linePrice;
    }

    // Discounts (location or eco) are shown as separate rows above the total when they apply.
    const discount = (await cartPage.discount.count()) ? parseMoney(await cartPage.discount.textContent()) : 0;
    const eco = (await cartPage.ecoDiscount.count()) ? parseMoney(await cartPage.ecoDiscount.textContent()) : 0;
    if (await cartPage.subtotal.count()) {
      expect(parseMoney(await cartPage.subtotal.textContent())).toBe(cents(sumOfLines));
    }
    expect(parseMoney(await cartPage.total.textContent())).toBe(cents(sumOfLines - Math.abs(discount) - Math.abs(eco)));
  });
});
