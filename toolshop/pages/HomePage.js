// Home page: the product grid, search and the header.
class HomePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.searchInput = page.getByTestId('search-query');
    this.searchButton = page.getByTestId('search-submit');
    this.searchTerm = page.getByTestId('search-term');
    this.noResults = page.getByTestId('no-results');
    this.productNames = page.getByTestId('product-name');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  async open() {
    await this.page.goto('/');
    await this.productNames.first().waitFor();
  }

  /** Searches and waits until the grid shows the results (not the products that were there before). */
  async search(term) {
    await this.searchInput.fill(term);
    // Toolshop's page sends the search as an HTTP QUERY request with the term in the JSON body
    // ({"q": "pliers"}), not in the URL, so match on the path plus the body.
    const results = this.page.waitForResponse((response) => {
      const request = response.request();
      return response.url().includes('/products/search') && (request.postData() || '').includes(JSON.stringify(term));
    });
    await this.searchButton.click();
    await results;
    await this.searchTerm.filter({ hasText: term }).waitFor();
  }

  /** Product names on the current page, trimmed. */
  async visibleProductNames() {
    return (await this.productNames.allTextContents()).map((name) => name.trim());
  }
}

module.exports = { HomePage };
