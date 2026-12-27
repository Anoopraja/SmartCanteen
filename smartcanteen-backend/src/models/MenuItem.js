import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true, index: true },
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 1 },
  available: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('MenuItem', schema);
