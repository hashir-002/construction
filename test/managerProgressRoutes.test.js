import assert from 'node:assert/strict';
import test from 'node:test';
import managerProgressRoutes from '../src/routes/managerRoutes/progressRoutes.js';

test('manager progress routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = managerProgressRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'post', path: '/manager/add-progress-update/:id' },
    { method: 'get', path: '/manager/get-progresses/:id' },
    { method: 'patch', path: '/manager/update-progress/:id' },
    { method: 'post', path: '/manager/add-progress-photo/:id' },
    { method: 'delete', path: '/manager/delete-progress-photo/:id' },
  ]);
});
