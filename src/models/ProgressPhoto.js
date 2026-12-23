import mongoose from 'mongoose';

const progressPhotoSchema = new mongoose.Schema({
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  progress_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ProgressUpdate', required: true },
  image_url: { type: String, required: true, trim: true },
}, {
  collection: 'progress_photos',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('ProgressPhoto', progressPhotoSchema);
