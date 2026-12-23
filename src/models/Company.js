import mongoose from 'mongoose';

const companySchema = new mongoose.Schema({
  company_name: { type: String, required: true, trim: true },
  company_code: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    unique: true,
  },
  owner_name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  address: { type: String, trim: true },
}, {
  collection: 'companies',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Company', companySchema);
