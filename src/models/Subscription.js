import mongoose from 'mongoose';

export const SUBSCRIPTION_TYPES = ['company', 'vendor', 'service'];

const subscriptionSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  service_provider_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceProvider',
    default: null,
  },
  subscription_type: { type: String, enum: SUBSCRIPTION_TYPES, required: true },
  plan: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  is_active: { type: Boolean, default: true },
}, {
  collection: 'subscription',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Subscription', subscriptionSchema);
