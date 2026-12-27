import mongoose from 'mongoose';

export default mongoose.model('Hostel', new mongoose.Schema({ name: { type: String, required: true, unique: true } }));
