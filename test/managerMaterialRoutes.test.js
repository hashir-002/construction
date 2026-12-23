import assert from 'node:assert/strict';
import test from 'node:test';
import managerMaterialRoutes from '../src/routes/managerRoutes/materialRoutes.js';

test('manager material routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = managerMaterialRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'get', path: '/manager/get-materials/:id' },
    { method: 'post', path: '/manager/add-material-consumption/:id' },
    {
      method: 'get',
      path: '/manager/get-purchase-transactions/:id/material/:materialId',
    },
    { method: 'post', path: '/manager/add-stock-request/:id' },
  ]);
});
