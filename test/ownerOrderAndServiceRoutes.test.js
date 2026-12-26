import assert from 'node:assert/strict';
import test from 'node:test';
import Request from '../src/models/Request.js';
import ownerOrderAndServiceRoutes from '../src/routes/ownerRoutes/orderandServiceRoutes.js';

test('owner order and service routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = ownerOrderAndServiceRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'get', path: '/owner/get-products' },
    { method: 'get', path: '/owner/get-product-details/:id' },
    { method: 'post', path: '/owner/order-product/:id' },
    { method: 'get', path: '/owner/get-my-orders' },
    { method: 'patch', path: '/owner/bid-price/:id' },
    { method: 'get', path: '/owner/get-deliveries/:id' },
    { method: 'delete', path: '/owner/cancel-order/:id' },
    { method: 'delete', path: '/owner/cancel-booking/:id' },
    { method: 'post', path: '/owner/send-visit-request' },
    { method: 'get', path: '/owner/get-all-requests' },
    { method: 'get', path: '/owner/get-project-services/:id' },
    { method: 'post', path: '/owner/book-service' },
  ]);
});

test('request prices are numeric and non-negative', async () => {
  assert.equal(Request.schema.path('quoted_price').instance, 'Number');
  assert.equal(Request.schema.path('final_price').instance, 'Number');

  const request = new Request({
    request_type: 'product_order',
    company_id: '507f1f77bcf86cd799439011',
    created_by: '507f1f77bcf86cd799439012',
    quoted_price: -1,
    final_price: -1,
  });
  const error = await request.validate().catch((validationError) => validationError);
  assert.ok(error.errors.quoted_price);
  assert.ok(error.errors.final_price);
});
