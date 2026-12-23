import assert from 'node:assert/strict';
import test from 'node:test';
import managerCompanyRoutes from '../src/routes/managerRoutes/companyRoutes.js';

test('manager company routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = managerCompanyRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'post', path: '/manager/join-company' },
    { method: 'get', path: '/manager/get-company' },
  ]);
});
