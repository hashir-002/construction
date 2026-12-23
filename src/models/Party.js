import mongoose from 'mongoose';

export const PARTY_TYPES = ['vendor', 'supplier', 'contractor', 'client', 'subcontractor'];

const partySchema = new mongoose.Schema({
  company_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  project_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, required: true, trim: true },
  party_type: { type: String, enum: PARTY_TYPES, required: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  provider_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceProvider', default: null },
}, {
  collection: 'parties',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

partySchema.index(
  { company_id: 1, project_id: 1, vendor_id: 1 },
  {
    unique: true,
    partialFilterExpression: { vendor_id: { $type: 'objectId' } },
  }
);

export default mongoose.model('Party', partySchema);
