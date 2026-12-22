class ProductsPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.searchInput = page.locator('#search_product');
    this.searchButton = page.locator('#submit_search');
    this.resultsHeading = page.getByRole('heading', { name: /Searched Products/i });
    this.productCards = page.locator('.features_items .productinfo');
    this.cartModal = page.locator('#cartModal');
    this.continueShoppingButton = this.cartModal.getByRole('button', { name: 'Continue Shopping' });
    this.viewCartLink = this.cartModal.getByRole('link', { name: 'View Cart' });
  }

  async open() {
    await this.page.goto('/products');
  }

  async search(term) {
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  /** Adds the product at the given position (0-based) to the cart. */
  async addToCartByIndex(index) {
    const card = this.productCards.nth(index);
    const name = (await card.locator('p').first().textContent())?.trim();
    await card.locator('a.add-to-cart').click();
    await this.cartModal.waitFor({ state: 'visible' });
    return name;
  }

  async continueShopping() {
    await this.continueShoppingButton.click();
    await this.cartModal.waitFor({ state: 'hidden' });
  }

  async viewCart() {
    await this.viewCartLink.click();
  }
}

module.exports = { ProductsPage };
