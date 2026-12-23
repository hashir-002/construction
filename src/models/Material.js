import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  material_name: { type: String, required: true, trim: true },
  category: { type: String, trim: true },
  unit: { type: String, required: true, trim: true },
}, {
  collection: 'materials',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

materialSchema.index(
  { company_id: 1, project_id: 1, material_name: 1 },
  { unique: true }
);

export default mongoose.model('Material', materialSchema);
