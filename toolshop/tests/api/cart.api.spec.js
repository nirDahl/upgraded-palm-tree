const { test, expect } = require('../../fixtures');

test.describe('Cart API', () => {
  test('a product added to a new cart can be read back @smoke @api', async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    const cartId = await api.createCart();

    await api.addToCart(cartId, product.id, 2);

    const cart = await api.getCart(cartId);
    expect(cart.cart_items).toHaveLength(1);
    expect(cart.cart_items[0]).toEqual(expect.objectContaining({ product_id: product.id, quantity: 2 }));
    expect(cart.cart_items[0].product.name).toBe('Combination Pliers');
  });

  test('adding the same product again increases the quantity @regression @api', async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    const cartId = await api.createCart();

    await api.addToCart(cartId, product.id, 1);
    await api.addToCart(cartId, product.id, 2);

    const cart = await api.getCart(cartId);
    expect(cart.cart_items).toHaveLength(1);
    expect(cart.cart_items[0].quantity).toBe(3);
  });

  test('a quantity of 0 is rejected @regression @api', async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    const cartId = await api.createCart();

    const res = await api.request.post(`/carts/${cartId}`, { data: { product_id: product.id, quantity: 0 } });
    expect(res.status()).toBe(422);
  });

  test('a product can be removed from the cart @regression @api', async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    const cartId = await api.createCart();
    await api.addToCart(cartId, product.id, 1);

    const res = await api.request.delete(`/carts/${cartId}/product/${product.id}`);
    expect(res.status()).toBe(204);
    expect((await api.getCart(cartId)).cart_items).toHaveLength(0);
  });

  test('an unknown cart returns 404 @regression @api', async ({ api }) => {
    const res = await api.request.get('/carts/01NOTAREALCARTID0000000000');
    expect(res.status()).toBe(404);
  });
});
