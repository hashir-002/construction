import assert from 'node:assert/strict';
import test from 'node:test';
import materialRoutes from '../src/routes/ownerRoutes/materialRoutes.js';

test('owner material routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = materialRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'post', path: '/owner/add-material' },
    { method: 'get', path: '/owner/get-materials/:id' },
    { method: 'delete', path: '/owner/delete-material/:id' },
    { method: 'post', path: '/owner/add-purchased-material-transaction/:id' },
    { method: 'post', path: '/owner/add-material-consumption/:id' },
    { method: 'get', path: '/owner/get-material-consumption/:id' },
    {
      method: 'get',
      path: '/owner/get-purchase-transactions/:id/material/:materialId',
    },
    { method: 'get', path: '/owner/get-stock-requests' },
    { method: 'patch', path: '/owner/accept-stock-request/:id' },
  ]);
});
