import { Router } from 'express';
import auth from './auth.js';
import menu from './menu.js';
import orders from './order.js';
import prints from './print.js';
import reviews from './review.js';
import admin from './admin.js';
import { listHostels } from '../controllers/adminController.js';

const router = Router();
router.get('/hostels', listHostels);
router.use('/auth', auth);
router.use('/menu', menu);
router.use('/orders', orders);
router.use('/prints', prints);
router.use('/reviews', reviews);
router.use('/admin', admin);
export default router;
