const { test, expect } = require('../../fixtures');

test.describe('Products API', () => {
  test('lists the first page of products @smoke @api', async ({ api }) => {
    const res = await api.request.get('/products');
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.current_page).toBe(1);
    expect(body.data.length).toBeGreaterThan(0);
    for (const product of body.data) {
      expect(product).toEqual(expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        price: expect.any(Number),
        in_stock: expect.any(Boolean),
      }));
    }
  });

  test('search returns only matching products @regression @api', async ({ api }) => {
    const res = await api.request.get('/products/search', { params: { q: 'pliers' } });
    expect(res.status()).toBe(200);

    const names = (await res.json()).data.map((p) => p.name);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.toLowerCase()).toContain('pliers');
  });

  test('sorting by price puts the cheapest first @regression @api', async ({ api }) => {
    const res = await api.request.get('/products', { params: { sort: 'price,asc' } });
    const prices = (await res.json()).data.map((p) => p.price);

    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('a product can be read by id @regression @api', async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');

    const res = await api.request.get(`/products/${product.id}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.name).toBe('Combination Pliers');
    expect(body.price).toBe(product.price);
  });

  test('an unknown product id returns 404 @regression @api', async ({ api }) => {
    const res = await api.request.get('/products/01NOTAREALPRODUCTID0000000');
    expect(res.status()).toBe(404);
  });
});
