import assert from 'node:assert/strict';
import test from 'node:test';
import { createReceipt } from '../src/controllers/vendorController/orderController.js';
import vendorOrderRoutes from '../src/routes/vendorRoutes/orderRoutes.js';

test('vendor order routes do not contain duplicate method/path pairs', () => {
  const registeredRoutes = vendorOrderRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  const routeKeys = registeredRoutes.map(({ method, path }) => `${method} ${path}`);
  assert.equal(new Set(routeKeys).size, routeKeys.length);
});

test('create receipt uses the correctly spelled singular route', () => {
  const receiptRoutes = vendorOrderRoutes.stack
    .filter((layer) => layer.route?.path.includes('receipt'))
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(receiptRoutes, [
    { method: 'post', path: '/vendor/create-receipt' },
  ]);
});

test('create receipt rejects the misspelled amount_recieved field', async () => {
  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  await createReceipt({ body: { amount_recieved: 100 } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: 'amount_recieved is misspelled; use amount_received',
  });
});
