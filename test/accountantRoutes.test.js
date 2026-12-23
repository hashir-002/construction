import assert from 'node:assert/strict';
import test from 'node:test';
import accountantCompanyRoutes from '../src/routes/accountantRoutes/companyRoutes.js';
import accountantFinanceRoutes from '../src/routes/accountantRoutes/financeRoutes.js';
import accountantProjectRoutes from '../src/routes/accountantRoutes/projectRoutes.js';

function registeredRoutes(router) {
  return router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      method: Object.keys(layer.route.methods)[0],
      path: layer.route.path,
    }));
}

test('accountant company routes expose the expected HTTP methods and paths', () => {
  assert.deepEqual(registeredRoutes(accountantCompanyRoutes), [
    { method: 'post', path: '/accountant/join-company' },
    { method: 'get', path: '/accountant/get-company' },
  ]);
});

test('accountant finance routes expose the expected HTTP methods and paths', () => {
  assert.deepEqual(registeredRoutes(accountantFinanceRoutes), [
    { method: 'post', path: '/accountant/add-client-payment/:id' },
    { method: 'get', path: '/accountant/get-financial-transactions/:id' },
    { method: 'post', path: '/accountant/add-payment/:id' },
    { method: 'post', path: '/accountant/add-party/:id' },
    { method: 'patch', path: '/accountant/update-party/:id' },
    { method: 'patch', path: '/accountant/update-payment/:id' },
    { method: 'delete', path: '/accountant/delete-party/:id' },
    { method: 'delete', path: '/accountant/delete-payment/:id' },
  ]);
});

test('accountant project routes expose the expected HTTP methods and paths', () => {
  assert.deepEqual(registeredRoutes(accountantProjectRoutes), [
    { method: 'get', path: '/accountant/get-projects' },
    { method: 'get', path: '/accountant/get-project-details/:id' },
  ]);
});
