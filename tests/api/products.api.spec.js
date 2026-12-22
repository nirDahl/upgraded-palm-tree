const { test, expect } = require('@playwright/test');

// The demo API returns JSON with a text/html content type, so parse the text.
async function json(response) {
  return JSON.parse(await response.text());
}

test.describe('Products API', () => {
  test('GET productsList returns products @smoke @api', async ({ request }) => {
    const res = await request.get('/api/productsList');
    expect(res.ok()).toBeTruthy();

    const body = await json(res);
    expect(body.responseCode).toBe(200);
    expect(body.products.length).toBeGreaterThan(0);

    // Basic contract check on the first product
    expect(body.products[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        name: expect.any(String),
        price: expect.any(String),
      })
    );
  });

  test('POST searchProduct finds matching items @regression @api', async ({ request }) => {
    const res = await request.post('/api/searchProduct', {
      form: { search_product: 'jean' },
    });
    const body = await json(res);

    expect(body.responseCode).toBe(200);
    expect(body.products.length).toBeGreaterThan(0);
    // The site matches on product name OR category (e.g. "Jeans"), so check both.
    for (const p of body.products) {
      const searchable = `${p.name} ${p.category?.category ?? ''}`.toLowerCase();
      expect(searchable, `"${p.name}" does not match "jean"`).toMatch(/jean/);
    }
  });

  test('POST verifyLogin with unknown user is rejected @regression @api', async ({ request }) => {
    const res = await request.post('/api/verifyLogin', {
      form: { email: `nobody_${Date.now()}@example.com`, password: 'nope' },
    });
    const body = await json(res);

    expect(body.responseCode).toBe(404);
    expect(body.message).toMatch(/User not found/i);
  });
});
