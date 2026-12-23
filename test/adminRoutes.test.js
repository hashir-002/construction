import assert from 'node:assert/strict';
import test from 'node:test';
import subscriptionRoutes from '../src/routes/adminRoutes/subscriptionRoutes.js';
import usersRoutes from '../src/routes/adminRoutes/usersRoutes.js';
import { requiredAdmin } from '../src/middleware/requireAuth.js';

function registeredRoutes(router) {
  return router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
      middlewareCount: layer.route.stack.length,
    }));
}

test('admin user routes expose protected endpoints', () => {
  assert.deepEqual(registeredRoutes(usersRoutes), [
    { method: 'get', path: '/admin/get-users', middlewareCount: 3 },
    { method: 'patch', path: '/admin/update-user/:id', middlewareCount: 3 },
    { method: 'delete', path: '/admin/delete-user/:id', middlewareCount: 3 },
  ]);
});

test('admin subscription routes expose protected endpoints', () => {
  assert.deepEqual(registeredRoutes(subscriptionRoutes), [
    {
      method: 'post',
      path: '/admin/create-company-subscription/:id',
      middlewareCount: 3,
    },
    {
      method: 'post',
      path: '/admin/create-vendor-subscription/:id',
      middlewareCount: 3,
    },
    {
      method: 'post',
      path: '/admin/create-provider-subscription/:id',
      middlewareCount: 3,
    },
    {
      method: 'patch',
      path: '/admin/invalidate-subscription/:id',
      middlewareCount: 3,
    },
  ]);
});

test('requiredAdmin only permits authenticated admin users', () => {
  let statusCode;
  let body;
  let nextCalled = false;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(value) {
      body = value;
      return this;
    },
  };

  requiredAdmin({ user: { role: 'owner' } }, response, () => { nextCalled = true; });
  assert.equal(statusCode, 403);
  assert.deepEqual(body, { message: 'Insufficient permissions' });
  assert.equal(nextCalled, false);

  requiredAdmin({ user: { role: 'admin' } }, response, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});
