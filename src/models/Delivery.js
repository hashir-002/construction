import mongoose from 'mongoose';

const deliverySchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  request_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true },
  quantity: { type: Number, required: true, min: 0 },
  status: { type: String, required: true, trim: true },
  delivered_date: Date,
}, {
  collection: 'deliveries',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Delivery', deliverySchema);
