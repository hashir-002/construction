import mongoose from 'mongoose';

const stockRequestSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  request_from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  req_from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  material_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
  quantity: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['sent', 'approved'], default: 'sent' },
}, {
  collection: 'stock_request',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('StockRequest', stockRequestSchema);
