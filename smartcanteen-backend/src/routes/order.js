import { Router } from 'express';
import * as c from '../controllers/orderController.js';
import * as s from '../utils/schemas.js';
import { validate } from '../middlewares/common.js';
import { auth } from '../middlewares/auth.js';

const router = Router();
router.get('/', auth('student', 'canteen'), c.listOrders);
router.post('/', auth('student'), validate(s.order), c.placeOrder);
router.patch('/:id/status', auth('canteen'), validate(s.orderStatus), c.updateStatus);
router.patch('/:id/cancel', auth('student'), c.cancelOrder);
export default router;
