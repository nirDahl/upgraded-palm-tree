const { test, expect } = require('../../fixtures');

test.describe('Search', () => {
  test('search shows only matching products @smoke', async ({ homePage }) => {
    await homePage.open();
    await homePage.search('pliers');

    await expect(homePage.searchTerm).toHaveText('pliers');
    const names = await homePage.visibleProductNames();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.toLowerCase(), `"${name}" should match "pliers"`).toContain('pliers');
  });

  test('a search with no matches says so @regression', async ({ homePage }) => {
    await homePage.open();
    await homePage.search('no-such-tool-xyz');

    await expect(homePage.noResults).toBeVisible();
    await expect(homePage.productNames).toHaveCount(0);
  });

  test('search results match the API @regression', async ({ homePage, api }) => {
    const apiNames = (await (await api.request.get('/products/search', { params: { q: 'hammer' } })).json())
      .data.map((p) => p.name).sort();

    await homePage.open();
    await homePage.search('hammer');

    await expect(homePage.productNames).toHaveCount(apiNames.length);
    expect((await homePage.visibleProductNames()).sort()).toEqual(apiNames);
  });
});
