import bcrypt from 'bcryptjs';
import Hostel from '../models/Hostel.js';
import User from '../models/User.js';
import { ApiError } from '../utils/index.js';

export const listHostels = async (req, res) => res.json(await Hostel.find().sort('name'));
export const addHostel = async (req, res) => res.status(201).json(await Hostel.create(req.body));

export const addCanteen = async (req, res) => {
  const { name, email, password, hostel } = req.body;
  if (!(await Hostel.exists({ _id: hostel }))) throw new ApiError(400, 'Invalid hostel');
  const user = await User.create({ name, email, hostel, role: 'canteen', password: await bcrypt.hash(password, 12) });
  res.status(201).json({ id: user.id, name, email, hostel });
};

export const listUsers = async (req, res) => res.json(await User.find().sort('-createdAt').limit(200));

export const setBlocked = async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $ne: 'admin' } }, { blocked: req.body.blocked }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  res.json(user);
};
