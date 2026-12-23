import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';

process.env.TOKEN_SECRET = 'test-token-secret-that-is-at-least-32-characters';
process.env.TOKEN_EXPIRES_IN = '30d';

const {
  TOKEN_TTL_SECONDS,
  createToken,
  getToken,
  tokenResponse,
  verifyToken,
} = await import('../src/utils/authTokens.js');

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

test('the single auth JWT lasts 30 days', () => {
  const record = { id: '507f1f77bcf86cd799439011' };
  const token = createToken(record, 'owner');
  const payload = jwt.decode(token);

  assert.equal(TOKEN_TTL_SECONDS, THIRTY_DAYS_SECONDS);
  assert.equal(payload.sub, record.id);
  assert.equal(payload.role, 'owner');
  assert.equal(payload.type, 'auth');
  assert.doesNotThrow(() => verifyToken(token));
  assert.doesNotThrow(() => jwt.verify(token, process.env.TOKEN_SECRET, {
    algorithms: ['HS256'], clockTimestamp: payload.iat + THIRTY_DAYS_SECONDS - 1,
  }));
  assert.throws(() => jwt.verify(token, process.env.TOKEN_SECRET, {
    algorithms: ['HS256'], clockTimestamp: payload.iat + THIRTY_DAYS_SECONDS,
  }), jwt.TokenExpiredError);
});

test('token response contains only one token', () => {
  assert.deepEqual(tokenResponse('auth-token'), {
    token: 'auth-token',
    token_type: 'Bearer',
    expires_in: THIRTY_DAYS_SECONDS,
  });
});

test('token is read only from a correctly formed Bearer header', () => {
  assert.equal(getToken({ headers: { authorization: 'Bearer auth-token' } }), 'auth-token');
  assert.equal(getToken({ headers: { authorization: 'bearer auth-token' } }), 'auth-token');
  assert.equal(getToken({ headers: { authorization: 'auth-token' } }), null);
  assert.equal(getToken({ headers: {} }), null);
});
