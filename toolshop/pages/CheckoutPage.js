// Checkout steps after the cart: sign-in, billing address and payment.
const { expect } = require('@playwright/test');

class CheckoutPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.continueSignedIn = page.getByTestId('proceed-2');
    this.street = page.getByTestId('street');
    this.houseNumber = page.getByTestId('house_number');
    this.city = page.getByTestId('city');
    this.state = page.getByTestId('state');
    this.country = page.getByTestId('country');
    this.postalCode = page.getByTestId('postal_code');
    this.continueToPayment = page.getByTestId('proceed-3');
    this.paymentMethod = page.getByTestId('payment-method');
    this.finishButton = page.getByTestId('finish');
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.orderConfirmation = page.locator('#order-confirmation');
  }

  /**
   * Fills the billing address the way a shopper does: country, house number and postcode.
   * Toolshop then looks up the postcode and fills in street, city and state, and it checks on
   * the server that they match, so typing your own city would make the order fail.
   * Returns the address the lookup filled in.
   */
  async fillAddress({ countryCode, houseNumber, postalCode }) {
    await this.country.selectOption(countryCode);
    await this.houseNumber.fill(houseNumber);
    const lookup = this.page.waitForResponse(
      (response) => response.url().includes('/postcode-lookup') && response.url().includes(encodeURIComponent(postalCode))
    );
    await this.postalCode.fill(postalCode);

    const response = await lookup;
    if (!response.ok()) throw new Error(`Postcode lookup failed: HTTP ${response.status()} ${await response.text()}`);
    const address = await response.json();
    await expect(this.city, 'the postcode lookup should fill in the city').toHaveValue(address.city);
    await expect(this.street).toHaveValue(address.street);
    return address;
  }

  /** Pays with the given method ("cash-on-delivery", "bank-transfer", ...) and confirms the order. */
  async payAndConfirm(method) {
    await this.paymentMethod.selectOption(method);
    await this.finishButton.click(); // first click checks the payment
    await this.paymentSuccess.waitFor();
    await this.finishButton.click(); // second click confirms the order
    await this.orderConfirmation.waitFor();
  }

  /**
   * Reads the invoice number from "Thanks for your order! Your invoice number is INV-...".
   * (The message is inserted as HTML and Angular strips the id from its inner span, so it can't be targeted.)
   */
  async readInvoiceNumber() {
    await expect(this.orderConfirmation).toContainText(/Your invoice number is INV-\d+/);
    return (await this.orderConfirmation.textContent()).match(/INV-\d+/)[0];
  }
}

module.exports = { CheckoutPage };
