const { test, expect } = require('../../fixtures');

test.describe('Product search', () => {
  test('search returns matching products @smoke', async ({ productsPage, testData }) => {
    const term = 'top';
    const expectedProducts = testData.searches[term];
    expect(expectedProducts, `Add "${term}" to SEARCH_TERMS in tests/setup/data.setup.js`).toBeDefined();
    const expected = expectedProducts.map((p) => p.name).sort();

    await productsPage.open();
    await productsPage.search(term);
    await expect(productsPage.resultsHeading).toBeVisible();
    await expect(productsPage.productCards.first()).toBeVisible();

    // The page must show exactly what the search API returns: nothing missing, nothing extra.
    // (Relevance of the API results themselves is checked in tests/api/products.api.spec.js.)
    const shown = (await productsPage.productCards.locator('p').allTextContents())
      .map((name) => name.trim())
      .sort();
    expect(shown).toEqual(expected);

    // Guards against a search that ignores the term and shows the whole catalog.
    expect(shown.length).toBeLessThan(testData.products.length);
  });

  test('search with no matches shows no products @regression', async ({ productsPage }) => {
    await productsPage.open();
    await productsPage.search('zzz-no-such-product-123');

    await expect(productsPage.resultsHeading).toBeVisible();
    await expect(productsPage.productCards).toHaveCount(0);
  });
});
