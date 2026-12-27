import { Router } from 'express';
import * as c from '../controllers/adminController.js';
import * as s from '../utils/schemas.js';
import { validate } from '../middlewares/common.js';
import { auth } from '../middlewares/auth.js';

const router = Router();
router.use(auth('admin'));
router.post('/hostels', validate(s.hostel), c.addHostel);
router.post('/canteens', validate(s.account), c.addCanteen);
router.get('/users', c.listUsers);
router.patch('/users/:id/block', validate(s.block), c.setBlocked);
export default router;
