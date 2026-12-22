const { test, expect } = require('../../fixtures');

test.describe('Product search', () => {
  test('search returns matching products @smoke', async ({ productsPage }) => {
    await productsPage.open();
    await productsPage.search('Top');

    await expect(productsPage.resultsHeading).toBeVisible();
    await expect(productsPage.productCards.first()).toBeVisible();

    // Every result should mention the search term
    const names = await productsPage.productCards.locator('p').allTextContents();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(name.toLowerCase()).toContain('top');
    }
  });

  test('search with no matches shows no products @regression', async ({ productsPage }) => {
    await productsPage.open();
    await productsPage.search('zzz-no-such-product-123');

    await expect(productsPage.resultsHeading).toBeVisible();
    await expect(productsPage.productCards).toHaveCount(0);
  });
});
