import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
  student: { type: ObjectId, ref: 'User', required: true, index: true },
  hostel: { type: ObjectId, ref: 'Hostel', required: true, index: true },
  items: [{ _id: false, menuItem: { type: ObjectId, ref: 'MenuItem' }, name: String, price: Number, qty: Number }],
  total: Number,
  status: { type: String, enum: ['placed', 'accepted', 'preparing', 'ready', 'collected', 'cancelled'], default: 'placed' },
}, { timestamps: true });

export default mongoose.model('Order', schema);
