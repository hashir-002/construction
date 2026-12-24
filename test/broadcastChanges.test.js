import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { broadcastChanges } from '../src/middleware/broadcastChanges.js';

function runMiddleware({ method = 'PATCH', statusCode = 200, user = { id: 'user-1', company_id: 'company-1' } } = {}) {
  const emitted = [];
  const io = { emit: (...args) => emitted.push(args) };
  const req = {
    method,
    originalUrl: '/api/v1/owner/update-project/123?include=details',
    path: '/api/v1/owner/update-project/123',
    user,
  };
  const res = new EventEmitter();
  res.statusCode = statusCode;
  let calledNext = false;

  broadcastChanges(io)(req, res, () => { calledNext = true; });
  res.emit('finish');
  return { calledNext, emitted };
}

test('broadcasts metadata after a successful authenticated mutation', () => {
  const { calledNext, emitted } = runMiddleware();

  assert.equal(calledNext, true);
  assert.equal(emitted.length, 1);
  assert.equal(emitted[0][0], 'data:changed');
  assert.deepEqual(emitted[0][1], {
    action: 'updated',
    resource: 'project',
    method: 'PATCH',
    changed_at: emitted[0][1].changed_at,
  });
  assert.doesNotThrow(() => new Date(emitted[0][1].changed_at).toISOString());
});

test('does not broadcast reads, failures, or unauthenticated mutations', () => {
  assert.equal(runMiddleware({ method: 'GET' }).emitted.length, 0);
  assert.equal(runMiddleware({ statusCode: 400 }).emitted.length, 0);
  assert.equal(runMiddleware({ user: null }).emitted.length, 0);
});

