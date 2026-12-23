import assert from 'node:assert/strict';
import test from 'node:test';
import progressRoutes from '../src/routes/ownerRoutes/progressRoutes.js';

test('owner progress routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = progressRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'post', path: '/owner/add-progress-update/:id' },
    { method: 'get', path: '/owner/get-progresses/:id' },
    { method: 'patch', path: '/owner/update-progress/:id' },
    { method: 'post', path: '/owner/add-progress-photo/:id' },
    { method: 'delete', path: '/owner/delete-progress-photo/:id' },
  ]);
});
