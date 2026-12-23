import mongoose from 'mongoose';

const stockTransactionSchema = new mongoose.Schema({
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  material_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
  supplier_name: {
    type: String,
    trim: true,
    default: null,
    required() {
      return this.transaction_type === 'purchase';
    },
  },
  transaction_type: { type: String, enum: ['purchase', 'consumed', 'returned'], required: true },
  quantity: { type: Number, required: true, min: 0 },
  unit_price: { type: Number, min: 0, default: 0 },
  discount: { type: Number, min: 0, default: null },
  total_amount: { type: Number, min: 0, default: 0 },
  transaction_date: { type: Date, required: true },
  recorded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  collection: 'stock_transactions',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('StockTransaction', stockTransactionSchema);
