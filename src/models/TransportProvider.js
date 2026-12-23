import mongoose from 'mongoose';

const transportProviderSchema = new mongoose.Schema({
  owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  business_name: { type: String, required: true, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  pincode: { type: String, trim: true },
  is_active: { type: Boolean, default: true },
}, {
  collection: 'transport_providers',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

transportProviderSchema.index({ owner_id: 1 }, { unique: true });

export default mongoose.model('TransportProvider', transportProviderSchema);
