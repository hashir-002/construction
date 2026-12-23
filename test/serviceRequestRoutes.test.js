import assert from 'node:assert/strict';
import test from 'node:test';
import serviceRequestRoutes from '../src/routes/serviceRoutes/requestRoutes.js';

test('service request routes expose the expected HTTP methods and paths', () => {
  const registeredRoutes = serviceRequestRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));

  assert.deepEqual(registeredRoutes, [
    { method: 'get', path: '/service/get-requests' },
    { method: 'patch', path: '/service/bidPrice/:id' },
    { method: 'patch', path: '/service/accept-service-request/:id' },
  ]);
});
