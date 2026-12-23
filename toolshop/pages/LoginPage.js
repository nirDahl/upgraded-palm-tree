// Sign-in page (/auth/login) and the account page it leads to.
class LoginPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.email = page.getByTestId('email');
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-submit');
    this.error = page.getByTestId('login-error');
    this.pageTitle = page.getByTestId('page-title');
    this.menu = page.getByTestId('nav-menu');
    this.signOut = page.getByTestId('nav-sign-out');
    this.signInLink = page.getByTestId('nav-sign-in');
  }

  async open() {
    await this.page.goto('/auth/login');
    await this.email.waitFor();
  }

  async login({ email, password }) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }

  /** Opens the sign-in page, signs in and waits for the account page. */
  async loginAs(user) {
    await this.open();
    await this.login(user);
    await this.pageTitle.filter({ hasText: 'My account' }).waitFor();
  }
}

module.exports = { LoginPage };
