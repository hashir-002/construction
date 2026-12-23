import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
  owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  shop_name: { type: String, required: true, trim: true },
  material_type: { type: String, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  pincode: { type: String, trim: true },
  location_link: { type: String, trim: true },
  description: { type: String, trim: true },
  is_active: { type: Boolean, default: true },
}, {
  collection: 'vendors',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

vendorSchema.index({ owner_id: 1 }, { unique: true });

export default mongoose.model('Vendor', vendorSchema);
