import mongoose from 'mongoose';

const receiptSchema = new mongoose.Schema({
  request_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true },
  receipt_number: { type: String, required: true, unique: true, trim: true },
  payer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  receiver_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount_received: { type: Number, required: true, min: 0 },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  product_quantity: { type: Number, required: true, min: 0 },
  provider_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceProvider', default: null },
  due_amount: { type: Number, min: 0, default: 0 },
}, {
  collection: 'receipts',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Receipt', receiptSchema);
