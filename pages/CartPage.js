class CartPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.rows = page.locator('#cart_info_table tbody tr');
    this.productNames = page.locator('#cart_info_table .cart_description h4 a');
  }

  async open() {
    await this.page.goto('/view_cart');
  }
}

module.exports = { CartPage };
