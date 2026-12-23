// Cart: the first step of /checkout.
class CartPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.rows = page.locator('table tbody tr').filter({ has: page.getByTestId('product-title') });
    this.subtotal = page.getByTestId('cart-subtotal');
    this.discount = page.getByTestId('cart-discount');
    this.ecoDiscount = page.getByTestId('cart-eco-discount');
    this.total = page.getByTestId('cart-total');
    this.proceedButton = page.getByTestId('proceed-1');
  }

  async open() {
    await this.page.goto('/checkout');
    await this.total.waitFor();
  }

  /** The cart line for a product, with its title, quantity, unit price and line price. */
  line(productName) {
    const row = this.rows.filter({ has: this.page.getByTestId('product-title').filter({ hasText: productName }) });
    return {
      row,
      title: row.getByTestId('product-title'),
      quantity: row.getByTestId('product-quantity'),
      unitPrice: row.getByTestId('product-price'),
      linePrice: row.getByTestId('line-price'),
    };
  }

  async proceed() {
    await this.proceedButton.click();
  }
}

module.exports = { CartPage };
