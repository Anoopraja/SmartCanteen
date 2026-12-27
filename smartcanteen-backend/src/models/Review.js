import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
  order: { type: ObjectId, ref: 'Order', required: true, unique: true },
  student: { type: ObjectId, ref: 'User', required: true },
  hostel: { type: ObjectId, ref: 'Hostel', required: true, index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: String,
  mediaUrl: String,
  mediaType: String,
}, { timestamps: true });

export default mongoose.model('Review', schema);
