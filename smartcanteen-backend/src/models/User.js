import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, trim: true, maxlength: 20, default: '' },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'canteen', 'admin'], default: 'student' },
  // hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel' },
  blocked: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model('User', schema);
