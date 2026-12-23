import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  product_name: { type: String, required: true, trim: true },
  category: { type: String, trim: true },
  brand: { type: String, trim: true },
  description: { type: String, trim: true },
  unit: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  stock_quantity: { type: Number, min: 0, default: 0 },
  image_url: { type: String, trim: true },
  is_available: { type: Boolean, default: true },
}, {
  collection: 'products',
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

export default mongoose.model('Product', productSchema);
