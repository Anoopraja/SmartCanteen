import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';

const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) throw new Error('Set ADMIN_EMAIL and a 12+ char ADMIN_PASSWORD');
await mongoose.connect(MONGO_URI);
if (!(await User.exists({ email: ADMIN_EMAIL.toLowerCase() })))
  await User.create({ name: 'Admin', email: ADMIN_EMAIL, role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 12) });
await mongoose.disconnect();
console.log('Admin ready');
