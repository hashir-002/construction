import mongoose from 'mongoose';

export const WORKER_TYPES = [
  'mason', 'helper', 'electrician', 'carpenter', 'plumber', 'supervisor',
];

const workerSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  full_name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
  wage_amount: { type: Number, min: 0, default: 0 },
  due_wage_amount: { type: Number, min: 0, default: 0 },
  worker_type: { type: String, enum: WORKER_TYPES, default: 'mason' },
}, {
  collection: 'workers',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('Worker', workerSchema);
