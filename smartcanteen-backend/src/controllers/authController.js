import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { ApiError, sendToken } from '../utils/index.js';

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
  sendToken(res, user, 201);
};

export const login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || user.blocked || !(await bcrypt.compare(req.body.password, user.password)))
    throw new ApiError(401, 'Invalid credentials');
  sendToken(res, user);
};

export const logout = (req, res) => res.clearCookie('token').status(204).end();
export const me = (req, res) => res.json(req.user);
