import MenuItem from '../models/MenuItem.js';
import { ApiError } from '../utils/index.js';

export const listMenu = async (req, res) => {
  const filter = { hostel: req.user.hostel };
  if (req.user.role === 'student') filter.available = true;
  res.json(await MenuItem.find(filter).sort('name'));
};

export const addItem = async (req, res) =>
  res.status(201).json(await MenuItem.create({ ...req.body, hostel: req.user.hostel }));

export const updateItem = async (req, res) => {
  const item = await MenuItem.findOneAndUpdate(
    { _id: req.params.id, hostel: req.user.hostel }, req.body, { new: true, runValidators: true });
  if (!item) throw new ApiError(404, 'Item not found');
  res.json(item);
};
