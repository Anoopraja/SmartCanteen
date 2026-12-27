import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as c from '../controllers/authController.js';
import * as s from '../utils/schemas.js';
import { validate } from '../middlewares/common.js';
import { auth } from '../middlewares/auth.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
router.post('/register', limiter, validate(s.registration), c.register);
router.post('/login', limiter, validate(s.login), c.login);
router.post('/logout', c.logout);
router.get('/me', auth(), c.me);
export default router;
