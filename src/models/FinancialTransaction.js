import mongoose from 'mongoose';

export const FINANCIAL_CATEGORIES = [
  'material_purchase',
  'labour_wage',
  'transport',
  'machines',
  'electricity',
  'client_payment',
  'maintenance',
];

const financialTransactionSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  party_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Party', default: null },
  transaction_type: { type: String, enum: ['income', 'expense', 'due'], required: true },
  category: { type: String, enum: FINANCIAL_CATEGORIES, required: true },
  amount: { type: String, required: true, trim: true },
  stock_transaction_id: { type: mongoose.Schema.Types.ObjectId, ref: 'StockTransaction', default: null },
  // Holds the Worker ObjectId while the worker exists. When a worker is deleted,
  // it is replaced with the worker's name so historical expenses remain readable.
  labour_id: { type: mongoose.Schema.Types.Mixed, default: null },
  transaction_date: { type: Date, required: true },
  recorded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  collection: 'financial_transactions',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('FinancialTransaction', financialTransactionSchema);
