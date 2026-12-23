import mongoose from 'mongoose';

const serviceProviderSchema = new mongoose.Schema({
  owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  business_name: { type: String, required: true, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  pincode: { type: String, trim: true },
  service_area: { type: String, trim: true },
  is_active: { type: Boolean, default: true },
}, {
  collection: 'service_providers',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

serviceProviderSchema.index({ owner_id: 1 }, { unique: true });

export default mongoose.model('ServiceProvider', serviceProviderSchema);
