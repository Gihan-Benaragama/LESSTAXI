import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, default: null },
  workDate: { type: String, required: true }, // YYYY-MM-DD, Asia/Colombo
}, { timestamps: true });

// The database itself allows only one open session per employee
attendanceSchema.index(
  { employee: 1 },
  { unique: true, partialFilterExpression: { checkOut: { $type: 'null' } } },
);
attendanceSchema.index({ employee: 1, workDate: 1 });

export default mongoose.model('Attendance', attendanceSchema);
