import assert from 'node:assert/strict';
import test from 'node:test';
import workerRoutes from '../src/routes/ownerRoutes/workerRoutes.js';

test('owner worker routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = workerRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'post', path: '/owner/add-worker' },
    { method: 'get', path: '/owner/get-all-workers/:id' },
    { method: 'get', path: '/owner/get-worker-details/:id' },
    { method: 'get', path: '/owner/get-worker-attendance/:id' },
    { method: 'patch', path: '/owner/update-worker/:id' },
    { method: 'delete', path: '/owner/delete-worker/:id' },
    { method: 'post', path: '/owner/mark-attendance/:id' },
    { method: 'patch', path: '/owner/clear-due/:id' },
  ]);
});
