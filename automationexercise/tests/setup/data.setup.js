// Runs once before the e2e tests (see "setup-data" in playwright.config.js).
// Calls the site's API and writes reference data that UI tests compare against.
const { test: setup, expect } = require('@playwright/test');
const { writeTestData } = require('../../support/test-data');

// Search terms the UI tests need expected results for. Add terms here as tests need them.
const SEARCH_TERMS = ['top', 'dress', 'jean'];

// The demo API returns JSON with a text/html content type, so parse the text.
async function json(response, what) {
  expect(response.ok(), `${what}: HTTP ${response.status()}`).toBeTruthy();
  const body = JSON.parse(await response.text());
  expect(body.responseCode, `${what}: responseCode`).toBe(200);
  return body;
}

function simplify(product) {
  return {
    id: product.id,
    name: product.name.trim(),
    price: product.price,
    brand: product.brand,
    category: product.category?.category,
    usertype: product.category?.usertype?.usertype,
  };
}

// Tagged so it is kept when runs are filtered with --grep @smoke or @regression.
setup('fetch reference data from the API @smoke @regression', async ({ request }) => {
  const all = await json(await request.get('/api/productsList'), 'productsList');
  // Sanity check: an empty list would make UI comparisons pass against an empty page.
  expect(all.products.length, 'productsList returned no products').toBeGreaterThan(0);

  const searches = {};
  for (const term of SEARCH_TERMS) {
    const body = await json(
      await request.post('/api/searchProduct', { form: { search_product: term } }),
      `searchProduct "${term}"`
    );
    expect(body.products.length, `searchProduct returned nothing for "${term}"`).toBeGreaterThan(0);
    searches[term] = body.products.map(simplify);
  }

  writeTestData({
    generatedAt: new Date().toISOString(),
    products: all.products.map(simplify),
    searches,
  });
});
