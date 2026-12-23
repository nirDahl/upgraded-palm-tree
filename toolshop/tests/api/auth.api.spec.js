const { test, expect } = require('../../fixtures');
const { CUSTOMER } = require('../../support/api');

test.describe('Auth API', () => {
  test('a customer can sign in and read their profile @smoke @api', async ({ api }) => {
    const token = await api.login(CUSTOMER);
    expect(token).toBeTruthy();

    const res = await api.request.get('/users/me', { headers: { Authorization: `Bearer ${token}` } });
    expect(res.status()).toBe(200);
    expect((await res.json()).email).toBe(CUSTOMER.email);
  });

  // Uses an unknown email on purpose: wrong passwords for a real account lock it after a few tries.
  test('wrong credentials are rejected @regression @api', async ({ api }) => {
    const res = await api.request.post('/users/login', {
      data: { email: `nobody-${Date.now()}@example.com`, password: 'wrong-password' },
    });
    expect(res.status()).toBe(401);
  });

  test('the profile needs a token @regression @api', async ({ api }) => {
    const res = await api.request.get('/users/me');
    expect(res.status()).toBe(401);
  });
});
