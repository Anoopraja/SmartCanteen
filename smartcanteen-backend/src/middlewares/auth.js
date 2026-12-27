import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/index.js';

export const auth = (...roles) => async (req, res, next) => {
  let id;
  try {
    ({ id } = jwt.verify(req.cookies.token, process.env.JWT_SECRET, { algorithms: ['HS256'] }));
  } catch {
    throw new ApiError(401, 'Login required');
  }
  const user = await User.findById(id);
  if (!user || user.blocked) throw new ApiError(401, 'Account unavailable');
  if (roles.length && !roles.includes(user.role)) throw new ApiError(403, 'Access denied');
  req.user = user;
  next();
};
