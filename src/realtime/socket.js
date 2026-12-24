import mongoose from 'mongoose';
import { Server } from 'socket.io';
import User from '../models/User.js';
import { verifyToken } from '../utils/authTokens.js';

function socketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) return authToken.trim();

  const authorization = socket.handshake.headers?.authorization;
  const bearerMatch = authorization?.trim().match(/^Bearer\s+([^\s]+)$/i);
  return bearerMatch?.[1] || null;
}

async function authenticateSocket(socket, next) {
  try {
    const token = socketToken(socket);
    if (!token) return next(new Error('Authentication required'));

    const payload = verifyToken(token);
    if (!mongoose.isValidObjectId(payload.sub)) {
      return next(new Error('Invalid token subject'));
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.is_active || user.role !== payload.role) {
      return next(new Error('Unauthorized'));
    }

    socket.data.user = {
      id: user.id,
      company_id: user.company_id?.toString() || null,
      role: user.role,
      account_type: user.account_type,
    };
    return next();
  } catch {
    return next(new Error('Invalid or expired token'));
  }
}

function allowedOrigins() {
  const configuredOrigins = process.env.CORS_ORIGIN
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return configuredOrigins?.length ? configuredOrigins : '*';
}

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins(),
      methods: ['GET', 'POST'],
    },
  });

  io.use(authenticateSocket);
  io.on('connection', (socket) => {
    const user = socket.data.user;
    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role}`);

    if (user.company_id) socket.join(`company:${user.company_id}`);
    if (user.account_type) socket.join(`account:${user.account_type}`);

    socket.emit('socket:ready', {
      socket_id: socket.id,
      connected_at: new Date().toISOString(),
    });
  });

  return io;
}

