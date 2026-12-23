const { test, expect } = require('../../fixtures');
const { CUSTOMER } = require('../../support/api');

test.describe('Checkout', () => {
  test('a signed-in customer can order and gets an invoice @regression', async ({
    api, loginPage, productPage, cartPage, checkoutPage,
  }) => {
    const product = await api.findProduct('Combination Pliers');

    await loginPage.loginAs(CUSTOMER);
    await productPage.open(product.id);
    await productPage.addToCart(1);

    await cartPage.open();
    await cartPage.proceed();
    await checkoutPage.continueSignedIn.click();
    const address = await checkoutPage.fillAddress({ countryCode: 'US', houseNumber: '12', postalCode: '62701' });
    expect(address.city, 'the postcode lookup should return a city').not.toBe('');
    await checkoutPage.continueToPayment.click();
    await checkoutPage.payAndConfirm('cash-on-delivery');

    await expect(checkoutPage.orderConfirmation).toContainText('Thanks for your order!');
    const invoiceNumber = await checkoutPage.readInvoiceNumber();

    // The order must also exist behind the UI, on the customer's account, with the billing city.
    const invoice = await api.findInvoice(await api.login(CUSTOMER), invoiceNumber);
    expect(invoice, `invoice ${invoiceNumber} should be on the customer's account`).toBeTruthy();
    expect(invoice.billing_city).toBe(address.city);
  });
});
