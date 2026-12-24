import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User, { ACCOUNT_TYPES, USER_ROLES } from '../models/User.js';
import {
  createToken,
  tokenResponse,
} from '../utils/authTokens.js';

function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  let phone = value.trim();
  const withCountryCode = phone.match(/^\+?\d{1,3}\s+(\d{7,15})$/);
  if (withCountryCode) phone = withCountryCode[1];
  if (/^\+91\d{10}$/.test(phone)) phone = phone.slice(3);
  return /^\d{7,15}$/.test(phone) ? phone : null;
}

function createSession(user) {
  return tokenResponse(createToken(user, user.role));
}

function userResponse(user) {
  return {
    id: user.id,
    company_id: user.company_id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    account_type: user.account_type,
    is_active: user.is_active,
    created_at: user.created_at,
  };
}

export async function registerUser(req, res) {
  const {
    company_id,
    full_name,
    email,
    password,
    phone,
    role = 'owner',
    account_type,
  } = req.body ?? {};
  const mobileNumber = normalizePhone(phone);

  if (typeof full_name !== 'string' || !full_name.trim()
      || typeof email !== 'string' || !email.trim()
      || typeof password !== 'string' || !mobileNumber) {
    return res.status(400).json({
      message: 'full_name, email, password, and a valid phone are required',
    });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  if (!USER_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid user role' });
  }
  if (account_type != null && !ACCOUNT_TYPES.includes(account_type)) {
    return res.status(400).json({ message: 'Invalid account type' });
  }
  if (company_id != null && !mongoose.isValidObjectId(company_id)) {
    return res.status(400).json({ message: 'Invalid company_id' });
  }

  try {
    const user = await User.create({
      company_id: company_id ?? null,
      full_name: full_name.trim(),
      email: email.trim(),
      password,
      phone: mobileNumber,
      role,
      account_type: account_type ?? null,
    });
    const tokens = createSession(user);
    return res.status(201).json({ ...tokens, user: userResponse(user) });
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern?.phone || error.keyValue?.phone) {
        return res.status(409).json({ message: 'Phone number already registered' });
      }
      return res.status(409).json({ message: 'A unique field is already registered' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('User registration failed:', error);
    return res.status(500).json({ message: 'Could not register user' });
  }
}

export async function login(req, res) {
  const { mobile_number, phone, password } = req.body ?? {};
  const mobileNumber = normalizePhone(mobile_number ?? phone);
  if (!mobileNumber || typeof password !== 'string') {
    return res.status(400).json({ message: 'A valid mobile_number and password are required' });
  }

  try {
    const phonePattern = new RegExp(`^(?:\\+?\\d{1,3}\\s+|\\+91)?${mobileNumber}$`);
    const user = await User.findOne({ phone: phonePattern }).select('+password');
    if (!user || !user.is_active || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid mobile number or password' });
    }
    const tokens = createSession(user);
    return res.status(200).json({ ...tokens, user: userResponse(user) });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ message: 'Could not log in' });
  }
}

export function getProfile(req, res) {
  return res.json({ user: userResponse(req.user) });
}

export async function updateProfile(req, res) {
  const body = req.body ?? {};
  const fields = Object.keys(body);
  if (!fields.length || fields.some(field => !['full_name', 'email', 'phone'].includes(field))) {
    return res.status(400).json({ message: 'Provide only full_name, email, or phone' });
  }

  const updates = {};
  for (const field of fields) {
    const value = field === 'phone' ? normalizePhone(body[field]) : typeof body[field] === 'string'
      ? body[field].trim()
      : '';
    if (!value || (field === 'email' && !/^\S+@\S+\.\S+$/.test(value))) {
      return res.status(400).json({ message: `Invalid ${field}` });
    }
    updates[field] = value;
  }

  try {
    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user: userResponse(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Phone number already registered' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Profile update failed:', error);
    return res.status(500).json({ message: 'Could not update profile' });
  }
}

export function logout(req, res) {
  return res.status(200).json({
    message: 'Logged out successfully. Remove the token from client storage.',
  });
}

// Preserve the existing controller names for clients still using the old auth paths.
export const registerAdmin = registerUser;
export const adminLogin = login;
