// Smoke checks for a locally started Toolshop (Practice Software Testing).
// Enough to prove the app works in CI; the full suite comes after the switch.
const { test, expect } = require('@playwright/test');

const API = process.env.TOOLSHOP_API || 'http://localhost:8091';
const CUSTOMER = { email: 'customer@practicesoftwaretesting.com', password: 'welcome01' };

test.describe('API', () => {
  test('lists products', async ({ request }) => {
    const res = await request.get(`${API}/products`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data.length, 'products on the first page').toBeGreaterThan(0);
    expect(body.data[0]).toEqual(expect.objectContaining({ id: expect.anything(), name: expect.any(String) }));
  });

  test('logs in the demo customer', async ({ request }) => {
    const res = await request.post(`${API}/users/login`, { data: CUSTOMER });
    expect(res.status()).toBe(200);
    expect((await res.json()).access_token).toBeTruthy();
  });
});

test.describe('Website', () => {
  test('home page shows products', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-test="product-name"]').first()).toBeVisible();
  });

  test('search finds matching products', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-test="search-query"]').fill('pliers');
    await page.locator('[data-test="search-submit"]').click();
    await expect(page.locator('[data-test="search-term"]')).toHaveText('pliers');

    const names = page.locator('[data-test="product-name"]');
    await expect(names.first()).toBeVisible();
    for (const name of await names.allTextContents()) {
      expect(name.toLowerCase(), `"${name.trim()}" should match "pliers"`).toContain('pliers');
    }
  });

  test('customer can sign in', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-test="nav-sign-in"]').click();
    await page.locator('[data-test="email"]').fill(CUSTOMER.email);
    await page.locator('[data-test="password"]').fill(CUSTOMER.password);
    await page.locator('[data-test="login-submit"]').click();
    await expect(page.locator('[data-test="page-title"]')).toContainText('My account');
  });
});
