import mongoose from 'mongoose';

const boqItemSchema = new mongoose.Schema({
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  item_name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  unit: { type: String, required: true, trim: true },
  estimated_quantity: { type: Number, required: true, min: 0 },
  estimated_rate: { type: Number, required: true, min: 0 },
  estimated_amount: { type: Number, required: true, min: 0 },
}, {
  collection: 'boq_items',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

export default mongoose.model('BoqItem', boqItemSchema);
