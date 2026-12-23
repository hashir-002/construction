import assert from 'node:assert/strict';
import test from 'node:test';
import managerProjectRoutes from '../src/routes/managerRoutes/projectRoutes.js';

test('manager project routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = managerProjectRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'get', path: '/manager/get-project' },
    { method: 'get', path: '/manager/get-project-details/:id' },
  ]);
});
