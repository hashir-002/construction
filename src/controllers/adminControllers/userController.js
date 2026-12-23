import mongoose from 'mongoose';
import User from '../../models/User.js';

const EDITABLE_USER_FIELDS = [
  'company_id',
  'full_name',
  'phone',
  'email',
  'password',
  'role',
  'account_type',
  'is_active',
];

function publicUser(user) {
  const value = user.toObject ? user.toObject() : { ...user };
  delete value.password;
  return value;
}

function userErrorResponse(error, res, fallbackMessage) {
  if (error.code === 11000) {
    return res.status(409).json({ message: 'A user with that unique value already exists' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${fallbackMessage}:`, error);
  return res.status(500).json({ message: fallbackMessage });
}

export async function getUsers(req, res) {
  try {
    const users = await User.find().sort({ created_at: -1 });
    return res.status(200).json({ users });
  } catch (error) {
    console.error('Users retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve users' });
  }
}

export async function updateUser(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid user id' });
  }

  const body = req.body ?? {};
  const suppliedFields = Object.keys(body);
  const invalidFields = suppliedFields.filter((field) => !EDITABLE_USER_FIELDS.includes(field));
  if (suppliedFields.length === 0) {
    return res.status(400).json({ message: 'Provide at least one user field to update' });
  }
  if (invalidFields.length > 0) {
    return res.status(400).json({
      message: `Fields cannot be updated: ${invalidFields.join(', ')}`,
    });
  }
  if (Object.hasOwn(body, 'password')
      && (typeof body.password !== 'string' || body.password.length < 6)) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    for (const field of suppliedFields) user[field] = body[field];
    await user.save();

    return res.status(200).json({
      message: 'User updated successfully',
      user: publicUser(user),
    });
  } catch (error) {
    return userErrorResponse(error, res, 'Could not update user');
  }
}

export async function deleteUser(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid user id' });
  }

  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json({
      message: 'User deleted successfully',
      user: publicUser(user),
    });
  } catch (error) {
    return userErrorResponse(error, res, 'Could not delete user');
  }
}
