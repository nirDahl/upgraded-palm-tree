class HomePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.nav = page.locator('.shop-menu');
    this.productsLink = this.nav.getByRole('link', { name: 'Products' });
    this.cartLink = this.nav.getByRole('link', { name: 'Cart' });
    this.loginLink = this.nav.getByRole('link', { name: /Signup \/ Login/ });
  }

  async open() {
    await this.page.goto('/');
  }

  async goToProducts() {
    await this.productsLink.click();
  }

  async goToLogin() {
    await this.loginLink.click();
  }
}

module.exports = { HomePage };
