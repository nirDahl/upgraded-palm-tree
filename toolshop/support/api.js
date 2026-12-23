// A small client for Toolshop's REST API (http://localhost:8091 by default).
// API tests use it directly; UI tests use it to look up data and to check results behind the UI.

const API_URL = process.env.TOOLSHOP_API || 'http://localhost:8091';

// Demo accounts created by Toolshop's seed data.
const CUSTOMER = { email: 'customer@practicesoftwaretesting.com', password: 'welcome01' };

class ToolshopApi {
  /** @param {import('@playwright/test').APIRequestContext} request  baseURL must be API_URL */
  constructor(request) {
    this.request = request;
  }

  async #json(response, what) {
    if (!response.ok()) {
      throw new Error(`${what} failed: HTTP ${response.status()} ${(await response.text()).slice(0, 300)}`);
    }
    return response.json();
  }

  /** Signs in and returns the access token. */
  async login(user = CUSTOMER) {
    const body = await this.#json(await this.request.post('/users/login', { data: user }), `Login as ${user.email}`);
    return body.access_token;
  }

  /** Finds a product from the demo data by its exact name. */
  async findProduct(name) {
    const body = await this.#json(
      await this.request.get('/products/search', { params: { q: name } }),
      `Searching for "${name}"`
    );
    const product = body.data.find((p) => p.name === name);
    if (!product) throw new Error(`Product "${name}" is not in Toolshop's demo data`);
    return product;
  }

  /** Finds a product that is out of stock (and not a rental), by walking the product pages. */
  async findOutOfStockProduct() {
    for (let page = 1; page <= 20; page++) {
      const body = await this.#json(await this.request.get('/products', { params: { page } }), 'Listing products');
      const product = body.data.find((p) => p.in_stock === false && !p.is_rental);
      if (product) return product;
      if (page >= body.last_page) break;
    }
    throw new Error("Toolshop's demo data has no out-of-stock product");
  }

  async createCart() {
    const body = await this.#json(await this.request.post('/carts'), 'Creating a cart');
    return body.id;
  }

  async addToCart(cartId, productId, quantity = 1) {
    return this.#json(
      await this.request.post(`/carts/${cartId}`, { data: { product_id: productId, quantity } }),
      'Adding to the cart'
    );
  }

  async getCart(cartId) {
    return this.#json(await this.request.get(`/carts/${cartId}`), 'Reading the cart');
  }

  /** Looks up one of the signed-in user's invoices by its number. Returns undefined if there is none. */
  async findInvoice(token, invoiceNumber) {
    const body = await this.#json(
      await this.request.get('/invoices/search', {
        params: { q: invoiceNumber },
        headers: { Authorization: `Bearer ${token}` },
      }),
      `Searching for invoice ${invoiceNumber}`
    );
    return body.data.find((invoice) => invoice.invoice_number === invoiceNumber);
  }
}

module.exports = { ToolshopApi, API_URL, CUSTOMER };
