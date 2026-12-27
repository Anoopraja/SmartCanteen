import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import { ApiError } from '../utils/index.js';

const previous = { accepted: 'placed', preparing: 'accepted', ready: 'preparing', collected: 'ready' };

export const placeOrder = async (req, res) => {
  const ids = req.body.items.map((i) => i.menuItem);
  const menu = await MenuItem.find({ _id: { $in: ids }, hostel: req.user.hostel, available: true });
  const items = req.body.items.map(({ menuItem, qty }) => {
    const found = menu.find((m) => m.id === menuItem);
    if (!found) throw new ApiError(400, 'Item not available');
    return { menuItem, qty, name: found.name, price: found.price };
  });
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  res.status(201).json(await Order.create({ student: req.user.id, hostel: req.user.hostel, items, total }));
};

export const listOrders = async (req, res) => {
  const filter = req.user.role === 'student' ? { student: req.user.id } : { hostel: req.user.hostel };
  res.json(await Order.find(filter).sort('-createdAt').limit(100).populate('student', 'name'));
};

export const updateStatus = async (req, res) => {
  const { status } = req.body;
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, hostel: req.user.hostel, status: previous[status] }, { status }, { new: true });
  if (!order) throw new ApiError(409, 'Invalid status change');
  res.json(order);
};

export const cancelOrder = async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, student: req.user.id, status: 'placed' }, { status: 'cancelled' }, { new: true });
  if (!order) throw new ApiError(409, 'Cannot cancel now');
  res.json(order);
};
