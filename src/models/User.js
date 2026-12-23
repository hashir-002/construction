import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

export const USER_ROLES = ['owner', 'site_manager', 'accountant', 'other', 'admin'];
export const ACCOUNT_TYPES = ['vendor', 'service', 'transport', 'company', 'admin'];

const userSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
  full_name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: { type: String, enum: USER_ROLES, required: true },
  account_type: { type: String, enum: ACCOUNT_TYPES, default: null },
  is_active: { type: Boolean, default: true },
}, {
  collection: 'users',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

export default mongoose.model('User', userSchema);
