import mongoose from 'mongoose';
import User from '../models/User.js';
import { authenticate } from './authenticate.js';

export async function requireAuth(req, res, next) {
  let payload;
  try {
    payload = await authenticate(req, res);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  if (!mongoose.isValidObjectId(payload.sub)) {
    return res.status(401).json({ message: 'Invalid token subject' });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user || !user.is_active || user.role !== payload.role) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    req.user = user;
    req.auth = payload;
    return next();
  } catch (error) {
    console.error('Authentication failed:', error);
    return res.status(500).json({ message: 'Could not verify access' });
  }
}

export function requireRoles(...roles) {
  return function authorizeRoles(req, res, next) {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    return next();
  };
}

export const requiredOwner = requireRoles('owner');
export const requiredManager = requireRoles('site_manager');
export const requiredAccountant = requireRoles('accountant');
export const requiredAdmin = requireRoles('admin');

export function requiredVendor(req, res, next) {
  if (!req.user || req.user.account_type !== 'vendor') {
    return res.status(403).json({ message: 'Vendor account required' });
  }
  return next();
}

export function requiredServiceProvider(req, res, next) {
  if (!req.user || req.user.account_type !== 'service') {
    return res.status(403).json({ message: 'Service provider account required' });
  }
  return next();
}
