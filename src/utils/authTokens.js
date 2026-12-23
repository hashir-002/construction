import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const TOKEN_EXPIRES_IN = process.env.TOKEN_EXPIRES_IN || '30d';

function durationToSeconds(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const match = String(value).trim().match(/^(\d+)\s*(s|m|h|d)$/i);
  if (!match) return fallback;
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return Number(match[1]) * multipliers[match[2].toLowerCase()];
}

export const TOKEN_TTL_SECONDS = durationToSeconds(TOKEN_EXPIRES_IN, 30 * 86400);

function tokenSecret() {
  return process.env.TOKEN_SECRET
    || process.env.ACCESS_TOKEN_SECRET
    || process.env.JWT_SECRET;
}

export function createToken(record, role) {
  return jwt.sign(
    { sub: record.id, role, type: 'auth' },
    tokenSecret(),
    { expiresIn: TOKEN_EXPIRES_IN, algorithm: 'HS256', jwtid: crypto.randomUUID() }
  );
}

export function verifyToken(token) {
  const payload = jwt.verify(token, tokenSecret(), { algorithms: ['HS256'] });
  if (payload.type !== 'auth') throw new jwt.JsonWebTokenError('Invalid token type');
  return payload;
}

export function getToken(req) {
  const authorization = req.headers.authorization?.trim();
  const bearerMatch = authorization?.match(/^Bearer\s+([^\s]+)$/i);
  return bearerMatch?.[1] || null;
}

export function tokenResponse(token) {
  return {
    token,
    token_type: 'Bearer',
    expires_in: TOKEN_TTL_SECONDS,
  };
}
