import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
  student: { type: ObjectId, ref: 'User', required: true, index: true },
  hostel: { type: ObjectId, ref: 'Hostel', required: true, index: true },
  fileName: String,
  publicId: String,
  pages: Number,
  copies: Number,
  color: Boolean,
  total: Number,
  status: { type: String, enum: ['pending', 'printed', 'collected', 'cancelled'], default: 'pending' },
}, { timestamps: true });

export default mongoose.model('PrintJob', schema);
