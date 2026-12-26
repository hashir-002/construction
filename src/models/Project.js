import mongoose from 'mongoose';

export const PROJECT_STATUSES = ['not_started', 'ongoing', 'paused', 'completed'];

const projectSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_name: { type: String, required: true, trim: true },
  client_name: { type: String, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  contract_amount: { type: Number, min: 0 },
  estimated_budget: { type: Number, min: 0 },
  project_balance: { type: Number, min: 0, default: 0 },
  project_expenses: { type: Number, min: 0, default: 0 },
  floors: { type: Number, min: 1 },
  start_date: Date,
  expected_end_date: Date,
  status: { type: String, enum: PROJECT_STATUSES, default: 'not_started' },
  manager_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, {
  collection: 'projects',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Project', projectSchema);
