import mongoose from 'mongoose';

const progressUpdateSchema = new mongoose.Schema({
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  completion_percentage: { type: Number, required: true, min: 0, max: 100 },
  status: { type: String, required: true, trim: true },
  updated_date: { type: Date, required: true },
  recorded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  collection: 'progress_updates',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('ProgressUpdate', progressUpdateSchema);
