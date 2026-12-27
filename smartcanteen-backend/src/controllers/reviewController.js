import Order from '../models/Order.js';
import Review from '../models/Review.js';
import { uploadBuffer } from '../config/cloudinary.js';
import { ApiError } from '../utils/index.js';

export const addReview = async (req, res) => {
  const { orderId, rating, comment } = req.body;
  const order = await Order.findOne({ _id: orderId, student: req.user.id, status: 'collected' });
  if (!order) throw new ApiError(403, 'Only collected orders can be reviewed');
  if (await Review.exists({ order: order.id })) throw new ApiError(409, 'Already reviewed');
  const data = { order: order.id, student: req.user.id, hostel: order.hostel, rating, comment };
  if (req.file) {
    data.mediaType = req.file.mime.startsWith('video') ? 'video' : 'image';
    const file = await uploadBuffer(req.file.buffer, { folder: 'reviews', resource_type: data.mediaType });
    data.mediaUrl = file.secure_url;
  }
  res.status(201).json(await Review.create(data));
};

export const listReviews = async (req, res) =>
  res.json(await Review.find({ hostel: req.user.hostel }).sort('-createdAt').limit(50).populate('student', 'name'));
