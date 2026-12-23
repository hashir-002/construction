import mongoose from 'mongoose';

const wageRecordSchema = new mongoose.Schema({
  worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  wage_date: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0 },
}, {
  collection: 'wage_records',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('WageRecord', wageRecordSchema);
