import mongoose from 'mongoose';

export const REQUEST_TYPES = ['product_order', 'shop_visit', 'service_booking'];

const requestSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  material_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', default: null },
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  provider_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceProvider', default: null },
  request_type: { type: String, enum: REQUEST_TYPES, required: true },
  quantity: { type: Number, min: 0 },
  requested_date: Date,
  pickup_address: { type: String, trim: true },
  delivery_address: { type: String, trim: true },
  quoted_price: { type: Number, min: 0 },
  final_price: { type: Number, min: 0 },
  final_agreed: { type: Boolean, default: false },
  status: { type: String, trim: true },
  created_by: { type: String, required: true, trim: true },
}, {
  collection: 'requests',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Request', requestSchema);
