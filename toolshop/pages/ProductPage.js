// Product detail page.
class ProductPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.increaseQuantity = page.getByTestId('increase-quantity');
    this.decreaseQuantity = page.getByTestId('decrease-quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.outOfStock = page.getByTestId('out-of-stock');
    this.addedToCartToast = page.getByText('Product added to shopping cart.');
  }

  async open(productId) {
    await this.page.goto(`/product/${productId}`);
    await this.name.waitFor();
  }

  /** Adds the product with the given quantity and waits for the confirmation. */
  async addToCart(quantity = 1) {
    await this.quantity.fill(String(quantity));
    await this.addToCartButton.click();
    await this.addedToCartToast.first().waitFor();
  }
}

module.exports = { ProductPage };
