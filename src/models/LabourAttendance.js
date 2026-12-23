import mongoose from 'mongoose';

const labourAttendanceSchema = new mongoose.Schema({
  worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  attendance_date: { type: Date, required: true },
  status: { type: String, enum: ['present', 'absent'], required: true },
  overtime_hours: { type: Number, min: 0, default: 0 },
  recorded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  is_paid: { type: Boolean, default: false },
}, {
  collection: 'labour_attendance',
  timestamps: { createdAt: 'created_at', updatedAt: false },
});

labourAttendanceSchema.index({ worker_id: 1, attendance_date: 1 }, { unique: true });

export default mongoose.model('LabourAttendance', labourAttendanceSchema);
