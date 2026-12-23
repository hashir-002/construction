import { getToken, verifyToken } from '../utils/authTokens.js';

export function authenticate(req) {
  const token = getToken(req);
  if (!token) throw new Error('Bearer token required');
  return verifyToken(token);
}
