import jwt from 'jsonwebtoken';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const sendToken = (res, user, status = 200) => {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  const prod = process.env.NODE_ENV === 'production';
  res.cookie('token', token, { httpOnly: true, secure: prod, sameSite: 'lax', maxAge: 86400000 });
  res.status(status).json({ id: user.id, name: user.name, role: user.role, hostel: user.hostel });
};
