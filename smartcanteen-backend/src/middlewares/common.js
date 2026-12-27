import { ApiError } from '../utils/index.js';

// Custom header forces a CORS preflight, so other origins cannot forge requests
export const csrf = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('X-Requested-With') === 'SmartCanteen') return next();
  next(new ApiError(403, 'CSRF check failed'));
};

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) return next(new ApiError(400, result.error.issues[0].message));
  req.body = result.data;
  next();
};

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'CastError' || err.name === 'MulterError') status = 400;
  if (err.code === 11000) [status, message] = [409, 'Already exists'];
  if (status >= 500) {
    console.error(err);
    message = 'Server error';
  }
  res.status(status).json({ message });
};
