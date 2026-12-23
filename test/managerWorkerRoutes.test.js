import assert from 'node:assert/strict';
import test from 'node:test';
import managerWorkerRoutes from '../src/routes/managerRoutes/workerRoutes.js';

test('manager worker routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = managerWorkerRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'post', path: '/manager/add-worker' },
    { method: 'get', path: '/manager/get-all-workers/:id' },
    { method: 'get', path: '/manager/get-worker-details/:id' },
    { method: 'patch', path: '/manager/update-worker/:id' },
    { method: 'delete', path: '/manager/delete-worker/:id' },
    { method: 'post', path: '/manager/mark-attendance/:id' },
    { method: 'patch', path: '/manager/clear-due/:id' },
  ]);
});
